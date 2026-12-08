"""H03: non-destructive optical placement; no change to source PNG or masks."""
import numpy as np
from PIL import Image

def frame(f):
    yy,xx=np.where(f>240)
    x0,x1=np.percentile(xx,[1,99]); y0,y1=np.percentile(yy,[1,99])
    return float(x0),float(y0),float(x1-x0),float(y1-y0)

def profile(alpha):
    im=Image.fromarray(alpha); box=im.getbbox(); a=np.asarray(im.crop(box),dtype=np.float64)/255
    h,w=a.shape; mass=a.sum(); yy,xx=np.indices(a.shape)
    return {'bbox':list(box),'width':w,'height':h,'mass':float(mass),'cx':float(((xx+.5)*a).sum()/mass/w),'cy':float(((yy+.5)*a).sum()/mass/h)}

def placement(p,fr):
    x,y,w,h=fr
    k=min((.085*w*h/p['mass'])**.5,.76*w/p['width'],.43*h/p['height'])
    iw,ih=max(1,round(p['width']*k)),max(1,round(p['height']*k))
    cx=.5+.60*(p['cx']-.5); cy=.5+.60*(p['cy']-.5)
    left=round(np.clip(x+.5*w-cx*iw,x+.10*w,x+.90*w-iw))
    top=round(np.clip(y+.42*h-cy*ih,y+.15*h,y+.69*h-ih))
    return (left,top,iw,ih)
