"""Pre-positioned anchored ornaments with explicit depth and support."""
from dataclasses import dataclass
import re
from PIL import Image, ImageChops
from .occlusion import Layer, assemble

@dataclass(frozen=True)
class AnchorProfile:
    template_id: str
    revision: int
    sha256: str
    points: dict

@dataclass(frozen=True)
class Ornament:
    layer: Layer
    anchor: str
    position: tuple

def compose_ornaments(base, context, ornaments, edges, protected, profile, template):
    if (profile.template_id,profile.revision,profile.sha256)!=tuple(template) or not re.fullmatch('[a-f0-9]{64}',profile.sha256):
        raise ValueError('Incompatible anchor profile')
    context, ornaments = tuple(context), tuple(ornaments)
    if not ornaments:
        raise ValueError('Missing ornament')
    support=Image.new('L',(512,512))
    for item in ornaments:
        if item.anchor not in profile.points or profile.points[item.anchor] is None:
            raise ValueError('Missing anchor')
        point=profile.points[item.anchor]
        if len(point)!=2 or any(type(v)!=int or not 0<=v<512 for v in point) or tuple(point)!=tuple(item.position):
            raise ValueError('Invalid or mismatched PNG anchor')
        if item.layer.support.mode!='L' or item.layer.support.size!=(512,512) or not item.layer.support.getpixel(tuple(point)):
            raise ValueError('Anchor outside support')
        support=ImageChops.lighter(support,item.layer.support.point([0]+[255]*255))
    result,order=assemble(base,context+tuple(o.layer for o in ornaments),edges,protected)
    context_ids={layer.id for layer in context}
    ids=[k for k in order if k in context_ids]
    witness,_=assemble(base,context,list(zip(ids,ids[1:])),protected)
    forbidden=ImageChops.invert(support)
    if any(ImageChops.multiply(ch,forbidden).getbbox() for ch in ImageChops.difference(witness,result).split()):
        raise ValueError('Outside ornament support changed')
    return witness,result,order

def validate_coverage(expected, actual):
    expected,actual=tuple(expected),tuple(actual)
    if not expected or len(set(expected))!=len(expected) or len(set(actual))!=len(actual) or set(expected)!=set(actual):
        raise ValueError('Incomplete or duplicate scenario coverage')
    return len(actual)
