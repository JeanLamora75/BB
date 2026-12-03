"""V2 hair adapters: preserve historical alpha-only facial-hair composition."""
from itertools import product
from PIL import Image, ImageChops
from scripts.portraits import production_pipeline as legacy

SIZE=(512,512)

def _check(im,mode):
    if im.mode!=mode or im.size!=SIZE:
        raise ValueError('Invalid image dimensions or mode')

def compose_facial_hair(base,mouth,essential,opening,slots,nose,clearance):
    for image in (base,mouth,*slots.values()):
        _check(image,'RGBA')
    for mask in (essential,opening,nose,*clearance.values()):
        _check(mask,'L')
    if not set(slots)<= {'beard','sideburns','mustache'}:
        raise ValueError('Independent facial hair slots required')
    binary=opening.point([0]+[255]*255)
    if ImageChops.subtract(binary,essential).getbbox() or ImageChops.subtract(binary,mouth.getchannel('A')).getbbox():
        raise ValueError('Opening must be opaque and inside essential mask')
    result,_=legacy.compose(base,mouth,essential,opening,slots,nose,clearance,exploratory=False)
    return result

def matrix(mouth_ids,hair_states):
    mouths,states=tuple(mouth_ids),tuple(hair_states)
    if not mouths or 'shaved' not in states or any(not isinstance(i,str) or not i for i in mouths+states):
        raise ValueError('Mouths and explicit shaved state required')
    if len(set(mouths))!=len(mouths) or len(set(states))!=len(states):
        raise ValueError('Duplicate matrix identifier')
    return tuple(product(mouths,states))

def compose_head_hair(base,rear,front):
    for image in (base,rear,front):
        _check(image,'RGBA')
    return Image.alpha_composite(Image.alpha_composite(rear,base),front)
