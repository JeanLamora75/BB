"""Rigid eyebrow adaptation in the PNG coordinate system."""
import math
from PIL import Image, ImageChops

SIZE = (512,512)

def check(im):
    if im.mode!='RGBA' or im.size!=SIZE:
        raise ValueError('Expected RGBA 512x512')

def rigid(layer, source, target, angle):
    check(layer)
    for point in (source,target):
        if len(point)!=2 or any(type(v) not in (int,float) or not math.isfinite(v) or not 0<=v<512 for v in point):
            raise ValueError('Invalid PNG anchor')
    if type(angle) not in (int,float) or not math.isfinite(angle):
        raise ValueError('Invalid rotation')
    rad=math.radians(angle)
    c,s=math.cos(rad),math.sin(rad)
    # Pixel-centre coordinates, forward clockwise in image coordinates.
    # Reject clipping before transformation, including subpixel boundary loss.
    box=layer.getchannel('A').getbbox()
    if box is None:
        raise ValueError('Empty eyebrow')
    for x,y in ((box[0]-.5,box[1]-.5),(box[2]-.5,box[1]-.5),(box[0]-.5,box[3]-.5),(box[2]-.5,box[3]-.5)):
        dx,dy=x-source[0],y-source[1]
        xx,yy=target[0]+c*dx-s*dy,target[1]+s*dx+c*dy
        if not (-.50000001<=xx<=511.50000001 and -.50000001<=yy<=511.50000001):
            raise ValueError('Eyebrow would be clipped')
    sx,sy=source[0]+.5,source[1]+.5
    tx,ty=target[0]+.5,target[1]+.5
    inverse=(c,s,sx-c*tx-s*ty,-s,c,sy+s*tx-c*ty)
    result=layer.transform(SIZE,Image.Transform.AFFINE,inverse,resample=Image.Resampling.NEAREST,fillcolor=(0,0,0,0))
    if not result.getchannel('A').getbbox():
        raise ValueError('Eyebrow disappeared')
    return result

def adapt(base, eyes, left, right, left_transform, right_transform):
    for image in (base,eyes,left,right): check(image)
    l=rigid(left,*left_transform)
    r=rigid(right,*right_transform)
    opaque=eyes.getchannel('A').point([0]*255+[255])
    for layer in (l,r):
        if ImageChops.multiply(layer.getchannel('A'),opaque).getbbox():
            raise ValueError('Eyebrow overlaps opaque eyes')
    if ImageChops.multiply(l.getchannel('A').point([0]+[255]*255),r.getchannel('A').point([0]+[255]*255)).getbbox():
        raise ValueError('Eyebrows overlap')
    witness=Image.alpha_composite(base,eyes)
    out=Image.alpha_composite(Image.alpha_composite(witness,l),r)
    if any(ImageChops.multiply(ch,opaque).getbbox() for ch in ImageChops.difference(witness,out).split()):
        raise ValueError('Protected eye pixels changed')
    return out

def require_matrix(ids):
    ids=tuple(ids)
    if len(ids)!=11 or set(ids)!={f'E{i:02}' for i in range(1,12)}:
        raise ValueError('Exactly eleven distinct gaze IDs required')
    return len(ids)
