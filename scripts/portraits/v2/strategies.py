"""Explicit strategy adapters for committed candidate composition."""
from PIL import Image, ImageChops
from .palette import recolor
from .ornaments import AnchorProfile, Ornament, compose_ornaments
from .occlusion import Layer
from .compositor import CompositionError

def anchored_candidate(base, layers, support, resolved, scenario, load):
    component=resolved['component']
    template=resolved['template']
    profile=resolved['profiles']['anchor']
    data=scenario['strategyParameters']
    names=data['layerAnchors']
    if len(names)!=len(layers) or set(names)!=set(component['anchors']):
        raise CompositionError('Explicit anchor per candidate layer required')
    if scenario.get('protected') is None or 'edges' not in scenario:
        raise CompositionError('Anchored composition requires graph and protection')
    context=[Layer(ref['id'],ref['category'],load(ref,'RGBA',(512,512)),
                   load(ref['support'],'L',(512,512))) for ref in scenario['before']+scenario['after']]
    identity=(template['templateId'],template['revision'],template['source']['sha256'])
    anchors=AnchorProfile(*identity,profile['points'])
    ornaments=[]
    for i,(name,layer) in enumerate(zip(names,layers)):
        if name not in anchors.points or anchors.points[name] is None:
            raise CompositionError('Missing candidate anchor')
        ornaments.append(Ornament(Layer(f'candidate-{i}',component['categoryId'],layer,support),
                                  name,tuple(anchors.points[name])))
    witness,result,_=compose_ornaments(base,context,ornaments,scenario['edges'],
        load(scenario['protected'],'L',(512,512)),anchors,identity)
    return witness,result

def palette_candidate(context,layers,support,resolved,scenario,load):
    component=resolved['component']
    if len(layers)!=1 or layers[0].tobytes()!=context.tobytes():
        raise CompositionError('Palette source must match the exact scenario witness')
    data=scenario['strategyParameters']
    masks={}
    for role,mask_id in data['roleMasks'].items():
        matches=[ref for ref in component['masks'] if ref['maskId']==mask_id]
        if len(matches)!=1 or mask_id=='support':
            raise CompositionError('Explicit unique chromatic mask required')
        mask=load(matches[0],'L',(512,512))
        if ImageChops.multiply(mask,support.point([255]+[0]*255)).getbbox():
            raise CompositionError('Chromatic mask outside support')
        masks[role]=mask
    result=recolor(context,masks,data['colors'],component['colorRoles'],algorithm=data['algorithm'])
    return context.copy(),result

def facial_hair_candidate(context,layers,support,resolved,scenario,load,*,control_only=False):
    from .hair import compose_facial_hair
    data=scenario['strategyParameters']
    slots={ref['slot']:image for ref,image in zip(resolved['component']['layers'],layers)}
    if len(slots)!=len(layers):
        raise CompositionError('Duplicate facial hair slots')
    for layer in layers:
        if ImageChops.multiply(layer.getchannel('A'),support.point([255]+[0]*255)).getbbox():
            raise CompositionError('Facial hair outside support')
    mouth=load(data['mouth'],'RGBA',(512,512))
    essential=load(data['essential'],'L',(512,512))
    opening=load(data['opening'],'L',(512,512))
    nose=load(data['noseProtection'],'L',(512,512))
    clearance={key:load(ref,'L',(512,512)) for key,ref in data['clearance'].items()}
    if not set(clearance)<=set(slots):
        raise CompositionError('Unknown clearance slot')
    witness=compose_facial_hair(context,mouth,essential,opening,{},nose,{})
    if control_only:
        return witness,witness.copy()
    return witness,compose_facial_hair(context,mouth,essential,opening,slots,nose,clearance)

def eyebrow_candidate(context,layers,support,resolved,scenario,load):
    from .eyebrows import adapt, rigid
    data=scenario['strategyParameters']
    if len(layers)!=1:
        raise CompositionError('One declared eyebrow pair required')
    source=layers[0]
    masks=[load(data[side+'Mask'],'L',(512,512)) for side in ('left','right')]
    if any(any(value not in (0,255) for value in mask.getdata()) for mask in masks):
        raise CompositionError('Binary eyebrow partition required')
    if ImageChops.multiply(*masks).getbbox() or ImageChops.multiply(source.getchannel('A'),ImageChops.invert(ImageChops.lighter(*masks))).getbbox():
        raise CompositionError('Invalid eyebrow partition')
    parts=[]
    transforms=[]
    points=resolved['profiles']['anchor']['points']
    if 'gazeGeometry' in data:
        from .anatomy import validate_geometry
        profile=data['gazeGeometry']
        validate_geometry(resolved['template'],profile,('brow-inner-image-left','brow-inner-image-right'))
        if profile.get('gazeSha256')!=data['eyes']['sha256']:
            raise CompositionError('Gaze geometry PNG mismatch')
        points=profile['points']
    elif scenario.get('matrixResources') is not None:
        raise CompositionError('Bound eyebrow scenario requires gaze geometry')
    for side,mask in zip(('left','right'),masks):
        part=source.copy()
        part.putalpha(ImageChops.multiply(source.getchannel('A'),mask))
        params=data[side]
        transform=(params['source'],points['brow-inner-image-'+side],params['angle'])
        if ImageChops.multiply(rigid(part,*transform).getchannel('A'),support.point([255]+[0]*255)).getbbox():
            raise CompositionError('Transformed eyebrow outside support')
        parts.append(part)
        transforms.append(transform)
    eyes=load(data['eyes'],'RGBA',(512,512))
    return Image.alpha_composite(context,eyes),adapt(context,eyes,*parts,*transforms)

def equipment_candidate(base,layers,support,resolved,scenario,load):
    from .equipment import resolve_variant,visible_layers
    from .occlusion import assemble
    data=scenario['strategyParameters']
    component=resolved['component']
    template=resolved['template']
    identity=(template['templateId'],template['revision'],template['source']['sha256'])
    variant=resolve_variant(data['position'],data['mapping'],data['variants'],identity)
    if (variant.get('componentId'),variant.get('componentRevision'))!=(component['componentId'],component['revision']):
        raise CompositionError('Equipment variant does not match candidate')
    context=[Layer(ref['id'],ref['category'],load(ref,'RGBA',(512,512)),load(ref['support'],'L',(512,512))) for ref in scenario['before']+scenario['after']]
    if 'teamColors' in data:
        layers=tint_equipment_layers(layers,support,component,data['teamColors'],load)
    elif resolved['compatibility']['requiresApprovedResources'] and set(component['colorRoles']) & {'team-primary','team-secondary'}:
        raise CompositionError('Approved equipment requires explicit team color binding')
    candidates=[Layer(f'candidate-{i}',component['categoryId'],image,support) for i,image in enumerate(layers)]
    all_layers=context+candidates
    ids=[layer.id for layer in all_layers]
    active=set(visible_layers(ids,data['helmetVisible'],data['helmetLayers'],data['occludedLayers']))
    candidate_ids={layer.id for layer in candidates}
    if not candidate_ids<=active:
        raise CompositionError('Candidate hidden in requested equipment state')
    protected=load(scenario['protected'],'L',(512,512))
    edges=scenario['edges']
    if any(a not in ids or b not in ids or a==b for a,b in edges):
        raise CompositionError('Invalid equipment graph edge')
    result,_=assemble(base,[layer for layer in all_layers if layer.id in active],[(a,b) for a,b in edges if a in active and b in active],protected)
    witness_ids=set(ids)-candidate_ids
    witness_active=witness_ids-set(data['helmetLayers']) if component['categoryId']=='helmet' else witness_ids & active
    witness,_=assemble(base,[layer for layer in context if layer.id in witness_active],[(a,b) for a,b in edges if a in witness_active and b in witness_active],protected)
    return witness,result

def tint_equipment_layers(layers,support,component,config,load):
    """Apply only committed, slot-specific masks; retain original alpha."""
    from .equipment import tint_team
    if set(config)!={'colors','slots'} or set(config['colors'])!={'team-primary','team-secondary'}:
        raise CompositionError('Explicit team palette required')
    if not {'team-primary','team-secondary'}<=set(component['colorRoles']):
        raise CompositionError('Team colors not authorized')
    declared={r['maskId']:r for r in component['masks']}
    slots=[r['slot'] for r in component['layers']]
    if len(slots)!=len(layers) or len(set(slots))!=len(slots) or set(config['slots'])!=set(slots):
        raise CompositionError('Exact equipment slots required')
    result=[]
    used=set()
    for slot,layer in zip(slots,layers):
        mapping=config['slots'][slot]
        if set(mapping)!={'team-primary','team-secondary'}:
            raise CompositionError('Both team masks required per colored slot')
        masks=[]
        for role in ('team-primary','team-secondary'):
            name=mapping[role]
            if name=='support' or name not in declared or name in used:
                raise CompositionError('Distinct committed team masks required')
            used.add(name)
            mask=load(declared[name],'L',(512,512))
            if ImageChops.multiply(mask,support.point([255]+[0]*255)).getbbox():
                raise CompositionError('Team mask outside support')
            masks.append(mask)
        result.append(tint_team(layer,*masks,config['colors']['team-primary'],config['colors']['team-secondary']))
    return result
