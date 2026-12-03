"""Versioned semantic tinting, independent of player identity."""
from PIL import Image, ImageChops

ALGORITHM = 'luminance-tint-v1'

def recolor(image, masks, colors, allowed_roles, *, algorithm=ALGORITHM):
    if algorithm != ALGORITHM:
        raise ValueError('Unknown palette algorithm')
    if image.mode != 'RGBA' or image.size != (512,512):
        raise ValueError('Expected RGBA 512x512')
    if not masks or set(masks)!=set(colors) or not set(masks)<=set(allowed_roles):
        raise ValueError('Missing or unauthorized chromatic role')
    alpha=image.getchannel('A')
    union=Image.new('L',image.size)
    result=image.convert('RGB')
    luminance=image.convert('L')
    for role in sorted(masks):
        mask,color=masks[role],colors[role]
        if mask.mode!='L' or mask.size!=image.size or ImageChops.subtract(mask,alpha).getbbox():
            raise ValueError('Invalid chromatic mask')
        selected=mask.point([0]+[255]*255)
        if not selected.getbbox() or ImageChops.multiply(selected,union).getbbox():
            raise ValueError('Empty or overlapping chromatic mask')
        if not isinstance(color,(tuple,list)) or len(color)!=3 or any(type(c)!=int or not 0<=c<=255 for c in color):
            raise ValueError('Invalid RGB color')
        union=ImageChops.lighter(union,selected)
        tint=Image.merge('RGB',tuple(luminance.point([round(i*c/255) for i in range(256)]) for c in color))
        result=Image.composite(tint,result,selected)
    result=result.convert('RGBA')
    result.putalpha(alpha)
    if any(ImageChops.multiply(ch,ImageChops.invert(union)).getbbox() for ch in ImageChops.difference(image,result).split()):
        raise ValueError('RGBA changed outside chromatic support')
    return result
