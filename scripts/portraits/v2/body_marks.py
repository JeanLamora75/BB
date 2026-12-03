"""Body-mark validation helpers; no artistic approval is implied."""
from PIL import Image, ImageChops

AXES = ('eyes','eyebrows','nose','mouth','hair')
SIZE = (512,512)

def validate_tattoo_axes(rows):
    if not isinstance(rows,(list,tuple)) or len(rows)!=4:
        raise ValueError('Four tattoo portraits required')
    for axis in AXES:
        values=[]
        for row in rows:
            if not isinstance(row,dict) or not isinstance(row.get(axis),str) or not row[axis].strip():
                raise ValueError('Missing variation axis: '+axis)
            values.append(row[axis])
        if len(set(values))!=4:
            raise ValueError('Repeated variation axis: '+axis)
    return 4

def recolor_ink(image,mask,category,role,color):
    """Apply a luminance-preserving ink tint only on an explicit chromatic mask."""
    if category not in ('tattoo','warpaint') or role!='personal-ink':
        raise ValueError('Unauthorized chromatic role')
    if image.mode!='RGBA' or mask.mode!='L' or image.size!=SIZE or mask.size!=SIZE:
        raise ValueError('Invalid layer or mask')
    if not isinstance(color,(tuple,list)) or len(color)!=3 or any(type(c)!=int or not 0<=c<=255 for c in color):
        raise ValueError('Invalid color')
    alpha=image.getchannel('A')
    if ImageChops.subtract(mask,alpha).getbbox():
        raise ValueError('Chromatic mask outside layer alpha')
    # Preserve tonal detail using luminance; mask strength selects the pixels,
    # not an additional alpha multiplier.
    luminance=image.convert('L')
    rgb=Image.merge('RGB',tuple(luminance.point([round(i*c/255) for i in range(256)]) for c in color))
    selected=mask.point([0]+[255]*255)
    result=Image.composite(rgb,image.convert('RGB'),selected).convert('RGBA')
    result.putalpha(alpha)
    return result
