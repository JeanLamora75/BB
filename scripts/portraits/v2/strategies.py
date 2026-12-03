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
