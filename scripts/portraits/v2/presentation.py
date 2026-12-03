"""Presentation-only compositing with explicit PNG geometry and protected zones."""
from PIL import Image, ImageChops
from .compositor import contact_sheet

SIZE=(512,512)

def _check(im,mode):
    if im.mode!=mode or im.size!=SIZE:
        raise ValueError('Invalid presentation image')

def place(layer, origin):
    """Place an uncropped RGBA source at integer PNG coordinates; never resize."""
    if layer.mode!='RGBA' or not layer.getchannel('A').getbbox():
        raise ValueError('Nonempty RGBA source required')
    if len(origin)!=2 or any(type(v)!=int for v in origin):
        raise ValueError('Invalid origin')
    x,y=origin
    if x<0 or y<0 or x+layer.width>512 or y+layer.height>512:
        raise ValueError('Presentation source would be clipped')
    out=Image.new('RGBA',SIZE)
    out.paste(layer,(x,y))
    return out

def anchored(layer, source_anchor, target_anchor, support):
    for point in (source_anchor,target_anchor):
        if len(point)!=2 or any(type(v)!=int for v in point):
            raise ValueError('Invalid anchor')
    if not (0<=source_anchor[0]<layer.width and 0<=source_anchor[1]<layer.height and all(0<=v<512 for v in target_anchor)):
        raise ValueError('Anchor outside image')
    out=place(layer,tuple(t-s for t,s in zip(target_anchor,source_anchor)))
    _check(support,'L')
    if ImageChops.multiply(out.getchannel('A'),support.point([255]+[0]*255)).getbbox():
        raise ValueError('Emblem outside support')
    return out

def compose_presentation(portrait, background, overlays, frame, support, protected):
    """Background behind portrait; overlays and frame above; verify full RGBA."""
    for im in (portrait,background,frame,*overlays):
        _check(im,'RGBA')
    for mask in (support,protected):
        _check(mask,'L')
    result=Image.alpha_composite(background,portrait)
    for layer in (*overlays,frame):
        result=Image.alpha_composite(result,layer)
    forbidden=ImageChops.lighter(support.point([255]+[0]*255),protected.point([0]+[255]*255))
    if any(ImageChops.multiply(ch,forbidden).getbbox() for ch in ImageChops.difference(portrait,result).split()):
        raise ValueError('Protected or out-of-support pixels changed')
    return portrait.copy(),result

def evidence_sheet(results):
    return contact_sheet(results,4)
