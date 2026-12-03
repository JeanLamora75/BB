"""Bind matrix declarations to immutable catalogue components and actual inputs."""
from .resolver import _json_blob, _select
from .contracts import validate
from .registry import load_registry_data
from PIL import ImageChops
from .palette import recolor, ALGORITHM

def bind_mouth_masks(component, params, *, shaved=False):
    """Require the actual mask references to belong to the selected mouth revision."""
    declared={mask['maskId']: (mask['path'],mask['sha256']) for mask in component['masks']}
    def check(role,ref):
        if declared.get(role)!=(ref['path'],ref['sha256']):
            raise ValueError('Mouth matrix mask mismatch: '+role)
    for role in ('essential','opening'):
        check(role,params[role])
    for slot,ref in params.get('clearance',{}).items():
        check('clearance',ref)

def bind_gaze_geometry(template, eyes, params):
    """Validate a gaze-specific geometry profile against its actual PNG revision."""
    from .anatomy import validate_geometry
    profile=params.get('gazeGeometry')
    if not isinstance(profile,dict):
        raise ValueError('Missing gaze-specific geometry')
    if (profile.get('gazeId'),profile.get('gazeRevision'),profile.get('gazeSha256')) != (
            eyes['componentId'],eyes['revision'],params['eyes']['sha256']):
        raise ValueError('Gaze geometry identity mismatch')
    if type(profile['gazeRevision']) is not int:
        raise ValueError('Exact gaze revision required')
    if not any((layer['path'],layer['sha256'])==(params['eyes']['path'],params['eyes']['sha256'])
               for layer in eyes['layers']):
        raise ValueError('Gaze geometry PNG mismatch')
    validate_geometry(template,profile,('brow-inner-image-left','brow-inner-image-right'))
    return profile['points']

def bind(root,commit,resolved,scenarios,load):
    profile=resolved['profiles']['scenario'].get('matrix')
    required=resolved['compatibility']['requiresApprovedResources']
    if not profile:
        if required: raise ValueError('Approved compatibility requires explicit matrix')
        return {'resourceBindingStatus':'NOT_RUN'}
    kind=profile['kind']
    if kind=='targeted':
        if required: raise ValueError('Targeted approval binding not implemented')
        return {'resourceBindingStatus':'NOT_RUN'}
    catalogue=_json_blob(root,commit,resolved['cataloguePath'])
    template=resolved['template']
    identity=dict(templateId=template['templateId'],revision=template['revision'],sha256=template['source']['sha256'])
    candidate=resolved['component']
    unapproved=set()
    for item in (template,candidate):
        if item['status']!='approved': unapproved.add(item.get('componentId',item.get('templateId')))
    registry=load_registry_data(validate('registry',_json_blob(root,commit,'scripts/portraits/v2/registry.json')))
    skin_depths={}
    bound_slots=[]
    head_hair={}
    categories={'eyes':'eyes','eyebrows':'eyebrows','nose':'nose','mouth':'mouth','hair':'hair-front','hairBack':'hair-back'}
    def checked(identifier,axis,bindings):
        ref=bindings[axis]
        if type(ref.get('revision')) is not int or ref['revision'] < 1:
            raise ValueError('Exact matrix resource revision required')
        if ref['componentId']!=identifier:
            raise ValueError('Matrix identity mismatch: '+axis)
        item=validate('component',_select(catalogue['components'],'componentId',identifier,ref['revision']))
        if identity not in item['compatibleTemplates']:
            raise ValueError('Matrix template mismatch')
        if required and item['status']!='approved':
            raise ValueError('Unapproved matrix component: '+identifier)
        if axis in categories and item['categoryId']!=categories[axis]:
            raise ValueError('Matrix category mismatch: '+axis)
        if axis=='facialHair' and item['categoryId'] not in ('beard','mustache','sideburns'):
            raise ValueError('Matrix hair category mismatch')
        if item['status']!='approved': unapproved.add(identifier)
        category=registry.get(item['categoryId'])
        slots=[layer['slot'] for layer in item['layers']]
        if len(set(slots))!=len(slots) or not set(slots)<=set(category.allowed_slots):
            raise ValueError('Invalid or duplicate matrix layer slot: '+identifier)
        for layer in item['layers']:
            load(layer,'RGBA',(512,512))
        for mask in item['masks']:
            load(mask,'L',(512,512))
        return item
    def pairs(refs):
        return {(r['path'],r['sha256']) for r in refs}
    present = [scenario.get('matrixResources') is not None for scenario in scenarios]
    if not any(present):
        if required: raise ValueError('Missing matrix resource bindings')
        return {'resourceBindingStatus':'NOT_RUN'}
    if not all(present):
        raise ValueError('Partially bound matrix is not permitted')
    for scenario in scenarios:
        bindings=scenario['matrixResources']
        params=scenario.get('strategyParameters',{})
        context=scenario['before']+scenario['after']
        if kind=='tattoo':
            if 'hairBack' not in scenario['variation']:
                raise ValueError('Explicit front and back hair bindings required')
            expected={axis:scenario['variation'][axis] for axis in categories}
            if set(bindings)!=set(expected): raise ValueError('Incomplete tattoo bindings')
            skin_depths[scenario['scenarioId']]=bind_skin_depth(resolved,scenario,load)
            if skin_depths[scenario['scenarioId']]['status']!='approved':
                unapproved.add(skin_depths[scenario['scenarioId']]['paletteId'])
                if required: raise ValueError('Approved skin palette required')
            items={}
            for axis,identifier in expected.items():
                item=checked(identifier,axis,bindings)
                if not pairs(item['layers'])<=pairs(context):
                    raise ValueError('Declared matrix layer not used: '+axis)
                items[axis]=item
            front,back=items['hair'],items['hairBack']
            if front['componentId']==back['componentId'] or pairs(front['layers']) & pairs(back['layers']):
                raise ValueError('Distinct front and back hair resources required')
            if len(front['layers'])!=1 or len(back['layers'])!=1:
                raise ValueError('Exactly one front and one back hair layer required')
            # Keep the physical rear layer behind the anatomical base. The front
            # layer stays in the declared context order. No implicit slot alias.
            rear=back['layers'][0]
            if sum((r['path'],r['sha256'])==(rear['path'],rear['sha256']) for r in context)!=1:
                raise ValueError('Rear hair layer must occur exactly once')
            head_hair[scenario['scenarioId']]=dict(front=front['layers'][0],back=rear)
        elif kind=='eyebrows':
            brow,eye=scenario['matrixCase']
            if set(bindings)!={'eyebrows','eyes'}: raise ValueError('Incomplete eyebrow bindings')
            b=checked(brow,'eyebrows',bindings)
            e=checked(eye,'eyes',bindings)
            if (b['componentId'],b['revision'])!=(candidate['componentId'],candidate['revision']) or pairs(e['layers'])!=pairs([params['eyes']]):
                raise ValueError('Eyebrow matrix inputs mismatch')
            bind_gaze_geometry(template,e,params)
        elif kind=='facial-hair':
            mouth,state=scenario['matrixCase']
            if state=='shaved':
                if set(bindings)!={'mouth'}:
                    raise ValueError('Shaved witness must bind only the mouth')
                m=checked(mouth,'mouth',bindings)
                if pairs(m['layers'])!=pairs([params['mouth']]):
                    raise ValueError('Shaved witness mouth mismatch')
                bind_mouth_masks(m,params,shaved=True)
                continue
            if set(bindings)!={'mouth','facialHair'}: raise ValueError('Incomplete facial hair bindings')
            m=checked(mouth,'mouth',bindings)
            h=checked(state,'facialHair',bindings)
            if (h['componentId'],h['revision'])!=(candidate['componentId'],candidate['revision']) or pairs(m['layers'])!=pairs([params['mouth']]):
                raise ValueError('Facial hair matrix inputs mismatch')
            bind_mouth_masks(m,params)
            bound_slots.append(dict(scenarioId=scenario['scenarioId'],slots=bind_hair_slots(h,candidate,params,required)))
    if skin_depths and len({tuple(v['color']) for v in skin_depths.values()})!=len(skin_depths):
        raise ValueError('Skin depth palettes must have distinct colors')
    result={'resourceBindingStatus':'PASS','boundCases':len(scenarios),
            'approvalBindingStatus':'BLOCKED' if unapproved else 'PASS',
            'unapprovedResources':sorted(unapproved),'skinDepthBindings':skin_depths,'hairSlotBindings':bound_slots}
    if head_hair:
        result['headHairBindings']=head_hair
    if unapproved:
        result.update(compatibilityStatus='BLOCKED',compatibilityReason='One or more bound resources are not approved')
    return result

def bind_skin_depth(resolved,scenario,load):
    """Select a versioned skin palette and verify its actual source mask."""
    profile=resolved['profiles']['palette']
    data=scenario.get('skinPalette')
    if not isinstance(data,dict) or set(data)!={'paletteId','revision'} or type(data['revision']) is not int or data['revision']<1:
        raise ValueError('Exact skin palette binding required')
    palette=_select(profile.get('skinPalettes',[]),'paletteId',data['paletteId'],data['revision'])
    if palette['skinDepth']!=scenario['variation']['skinDepth'] or palette.get('algorithm')!=ALGORITHM:
        raise ValueError('Skin depth palette mismatch')
    if palette.get('status') not in ('candidate','approved'):
        raise ValueError('Invalid skin palette status')
    if palette.get('templateSha256')!=resolved['template']['source']['sha256']:
        raise ValueError('Skin palette template mismatch')
    mask=load(palette['mask'],'L',(512,512))
    if not mask.getbbox():
        raise ValueError('Empty skin palette mask')
    color=palette['color']
    if not isinstance(color,list) or len(color)!=3 or any(type(v) is not int or not 0<=v<=255 for v in color):
        raise ValueError('Invalid skin palette color')
    return dict(paletteId=data['paletteId'],revision=data['revision'],skinDepth=palette['skinDepth'],
                mask=palette['mask'],color=color,status=palette['status'])

def apply_skin_depth(base,resolved,scenario,load):
    binding=bind_skin_depth(resolved,scenario,load)
    result=recolor(base,{'skin':load(binding['mask'],'L',(512,512))},
                   {'skin':binding['color']},('skin',))
    if result.tobytes()==base.tobytes():
        raise ValueError('Skin palette did not change actual pixels')
    return result

def bind_hair_slots(hair,candidate,params,required=False):
    """Bind every consumed slot, without allowing aliases or substitutions."""
    def index(item):
        slots={r['slot']:(r['path'],r['sha256']) for r in item['layers']}
        if len(slots)!=len(item['layers']) or len(set(slots.values()))!=len(slots):
            raise ValueError('Duplicate facial hair slot or resource')
        return slots
    slots=index(hair)
    if slots!=index(candidate):
        raise ValueError('Facial hair slot resources mismatch')
    if not set(params.get('clearance',{}))<=set(slots):
        raise ValueError('Clearance references unknown facial hair slot')
    declared=params.get('hairSlots')
    if declared is None and (required or len(slots)>1):
        raise ValueError('Explicit facial hair slot binding required')
    if declared is not None:
        if set(declared)!=set(slots) or any((r['path'],r['sha256'])!=slots[s] for s,r in declared.items()):
            raise ValueError('Declared facial hair slot mismatch')
    return {s:dict(path=p,sha256=h) for s,(p,h) in slots.items()}

