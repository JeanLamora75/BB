"""Template-specific anatomy gate, independent of species and gender."""
import math
import re

def validate_geometry(template, profile, required_anchors):
    source=template['source']
    expected=(template['templateId'],template['revision'],source['sha256'])
    actual=(profile.get('templateId'),profile.get('templateRevision'),profile.get('sourceSha256'))
    if actual!=expected or not re.fullmatch('[a-f0-9]{64}',source['sha256']):
        raise ValueError('Geometry profile does not match exact template')
    if type(profile.get('revision')) is not int or profile['revision']<1:
        raise ValueError('Versioned geometry required')
    if profile.get('coordinateSpace')!='png-512':
        raise ValueError('Explicit PNG coordinate space required')
    points=profile.get('points')
    if not isinstance(points,dict):
        raise ValueError('Missing geometry points')
    for name, point in points.items():
        if point is None:
            continue
        if not isinstance(point,(list,tuple)) or len(point)!=2 or any(type(v) not in (int,float) or not math.isfinite(v) or not 0<=v<512 for v in point):
            raise ValueError('Invalid PNG anchor: '+name)
    if any(points.get(name) is None for name in required_anchors):
        raise ValueError('Missing applicable anatomical anchor')
    bounds=profile.get('bounds')
    if not isinstance(bounds,list) or len(bounds)!=4 or any(type(v)!=int for v in bounds) or not (0<=bounds[0]<bounds[2]<=512 and 0<=bounds[1]<bounds[3]<=512):
        raise ValueError('Invalid anatomical bounds')
    for name in required_anchors:
        x,y=points[name]
        if not (bounds[0]<=x<bounds[2] and bounds[1]<=y<bounds[3]):
            raise ValueError('Required anchor outside declared bounds: '+name)
    return {'geometryStatus':'PASS','artisticStatus':'PENDING_HUMAN'}

def gate(template, profile, component, category):
    anchors=tuple(set(category.required_anchors)|set(component.get('anchors',[])))
    if category.composition_strategy=='anchored-overlay' and not anchors:
        raise ValueError('Explicit anchors required for anchored anatomy')
    return validate_geometry(template,profile,anchors)
