"""Bind matrix declarations to immutable catalogue components and actual inputs."""
from .resolver import _json_blob, _select
from .contracts import validate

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
    categories={'eyes':'eyes','eyebrows':'eyebrows','nose':'nose','mouth':'mouth','hair':'hair'}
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
            expected={axis:scenario['variation'][axis] for axis in categories}
            if set(bindings)!=set(expected): raise ValueError('Incomplete tattoo bindings')
            for axis,identifier in expected.items():
                item=checked(identifier,axis,bindings)
                if not pairs(item['layers'])<=pairs(context):
                    raise ValueError('Declared matrix layer not used: '+axis)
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
    return {'resourceBindingStatus':'PASS','boundCases':len(scenarios)}
