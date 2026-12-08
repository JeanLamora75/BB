"""Ten two-colour compositions on the approved R02 alpha partition.
Requires Pillow, numpy, scipy. No network or generated imagery.
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageColor
from scipy import ndimage as ndi

def load_shape(folder):
    folder=Path(folder)
    f=np.array(Image.open(folder/'fabric-mask.png').convert('L'),dtype=np.float32)
    t=np.array(Image.open(folder/'trim-mask.png').convert('L'),dtype=np.float32)
    l=np.array(Image.open(folder/'lighting.png').convert('L'),dtype=np.float32)
    h=np.array(Image.open(folder/'hardware.png').convert('RGBA'),dtype=np.uint8)
    a=f+h[:,:,3].astype(np.float32)
    if f.shape!=(1024,1024) or np.any(a>255) or np.any(t>f): raise ValueError('Invalid R02 alpha partition')
    return f,t,l,h,a

def load_motif(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))

def geometry(f,h,lighting=None,shape_id=None):
    # Ignore tiny isolated fibres when defining the normalized coordinate frame.
    cloth=f>127
    ys,xs=np.where(cloth)
    x0,x1=np.percentile(xs,[.5,99.5]); y0,y1=np.percentile(ys,[.2,99.8])
    yy,xx=np.indices(f.shape,dtype=np.float32)
    u=(xx-x0)/(x1-x0); v=(yy-y0)/(y1-y0)
    # Fill holes and close small gaps from fraying. Restore covered cloth below the
    # upper edge of the textile to prevent a painted border tracing leather straps.
    silhouette=ndi.binary_fill_holes(cloth)
    top=np.full(f.shape[1],np.nan)
    for x in range(int(x0),int(x1)+1):
        rows=np.flatnonzero(cloth[:,x]);
        if len(rows) and rows[0]<y0+45 and not np.any(h[round(y0):round(y0)+25,x,3]>127):top[x]=rows[0]
    valid=np.flatnonzero(np.isfinite(top))
    if len(valid)>2:
        top=np.interp(np.arange(len(top)),valid,top[valid]);top=ndi.median_filter(top,9)
        silhouette|=(h[:,:,3]>127)&(yy>=top[None,:])&(yy<y0+80)&(xx>=x0)&(xx<=x1)
    silhouette=ndi.binary_fill_holes(ndi.binary_closing(silhouette,iterations=3))
    # Border follows exterior outline, but does not encircle interior tears.
    # B08 border is applied to the original cloth before damage.
    sid=(shape_id or '').lower()
    if sid=='b08':
        nominal=(xx>=x0)&(xx<=x1)&(yy>=y0)&(yy<=y1)
        if len(valid)>2: nominal &= yy>=top[None,:]
        silhouette=nominal
    else:
        silhouette=ndi.gaussian_filter(silhouette.astype(np.float32),1.6)>.49
    if sid=='b06':
        distance=ndi.distance_transform_cdt(silhouette,metric='chessboard').astype(np.float32)
    else:
        distance=ndi.distance_transform_edt(silhouette).astype(np.float32)
    if lighting is not None:
        # Bounded displacement from relief; no resampling of image or alpha.
        weight=f/255
        def blur(sigma):
            return ndi.gaussian_filter(lighting*weight,sigma)/np.maximum(ndi.gaussian_filter(weight,sigma),1e-5)
        relief=blur(5); broad=blur(18)
        gy,gx=np.gradient(relief)
        texture=lighting-blur(1.4)
        fade=np.clip(distance/12,0,1)*np.clip(f/180,0,1)
        dx=np.clip(1.4*gx+.055*(relief-broad)+.035*texture,-3,3)*fade
        dy=np.clip(1.8*gy+.075*(relief-broad)+.04*texture,-4,4)*fade
        u=u+dx/(x1-x0); v=v+dy/(y1-y0)
        distance=distance+.45*np.clip(texture/15,-1,1)*fade
    return u,v,distance,float(x1-x0),float(y1-y0)

def secondary_mask(f,h,motif,geo=None):
    u,v,d,w,hgt=geometry(f,h) if geo is None else geo
    k=motif['kind']; p=motif['parameters']; px=1/w; py=1/hgt
    def aa(s,edge):return np.clip(.5+s/max(edge,1e-6),0,1).astype(np.float32)
    if k=='primary':b=np.zeros_like(f)
    elif k=='border':b=aa(w*p['width']-d,1.7)
    elif k=='vertical':b=aa(u-p['split'],px)
    elif k=='horizontal':b=aa(v-p['split'],py)
    elif k=='diagonal':b=aa(v-u,np.hypot(px,py))
    elif k=='chevron':
        center=p['top']+p['height']*(1-np.abs(2*u-1)); b=aa(p['thickness']/2-np.abs(v-center),np.hypot(py,2*p['height']*px))
    elif k=='cross':b=np.maximum(aa(p['width']/2-np.abs(u-.5),px),aa(p['height']/2-np.abs(v-.5),py))
    elif k=='central-diamond':b=aa(1-np.abs(u-.5)/p['half_width']-np.abs(v-.5)/p['half_height'],np.hypot(px/p['half_width'],py/p['half_height']))
    elif k=='checkerboard':
        # antialias grid lines independently; clamp to edge cells for fringe
        ux=np.clip(u,0,1-1e-6)*p['columns'];vy=np.clip(v,0,1-1e-6)*p['rows']
        def parity(z,edge):
            c=np.floor(z); q=z-c; s=np.where(c%2==0,1.,0.); blend=np.clip(np.minimum(q,1-q)/edge+.5,0,1); return .5+(s-.5)*blend
        q=parity(ux,px*p['columns']);r=parity(vy,py*p['rows']);b=(q*r+(1-q)*(1-r)).astype(np.float32)
    elif k=='thirds':b=aa(p['split']-u,px)
    else:raise ValueError(k)
    return np.where(f>0,b,0).astype(np.float32)

def render(shape,motif,primary,secondary,geo=None,secondary_fraction=None,shape_id=None,wear=None):
    f,t,l,h,a=shape
    b=secondary_mask(f,h,motif,geometry(f,h,l,shape_id) if geo is None else geo) if secondary_fraction is None else secondary_fraction
    # Physical stitching follows the underlying composition. This prevents a second
    # border on every motif and guarantees M01 really is a single textile colour.
    c1=np.array(ImageColor.getrgb(primary),dtype=np.float32);c2=np.array(ImageColor.getrgb(secondary),dtype=np.float32)
    col=c1+(c2-c1)*b[:,:,None]
    # Worn pigment at the colour junctions, using the existing wear map.
    if wear is not None and motif['kind']!='primary':
        edge=ndi.maximum_filter(b, size=5)-ndi.minimum_filter(b,size=5)
        erosion=np.clip((255-wear.astype(np.float32))/255,0,1)
        fade=.20*edge*erosion*(f>0)
        neutral=(c1+c2)*.5
        col=col*(1-fade[:,:,None])+neutral*fade[:,:,None]
    q=l/128;sh=np.minimum(q,1)**.90;hi=np.maximum(q-1,0)
    tint=np.clip(col*sh[:,:,None]+(255-col)*(.40*hi[:,:,None])+np.maximum(1-q,0)[:,:,None]*np.array([3,2,1],np.float32),0,255)
    ha=h[:,:,3].astype(np.float32)
    rgb=np.divide(tint*f[:,:,None]+h[:,:,:3]*ha[:,:,None],a[:,:,None],out=np.zeros_like(tint),where=a[:,:,None]>0)
    return Image.fromarray(np.dstack([np.rint(rgb).astype('uint8'),a.astype('uint8')]))
