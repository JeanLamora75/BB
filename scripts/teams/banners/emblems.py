"""EP02 painted emblem compositor for the C02 engine. Requires Pillow/numpy/scipy."""
import numpy as np
from PIL import Image, ImageColor
from scipy import ndimage as ndi

def apply_emblem(banner, shape, wear, emblem, ink, outline=None, center=None, width_fraction=.70, emblem_id=None):
    f,t,l,h,a=shape
    arr=np.array(banner.convert('RGBA')); orig=arr.copy()
    yy,xx=np.where(f>240); x0,x1=np.percentile(xx,[1,99]); y0,y1=np.percentile(yy,[1,99]);
    cx,cy=center or ((x0+x1)/2,y0+.39*(y1-y0))
    mask=emblem.convert('L'); mask=mask.crop(mask.getbbox()); k=min(width_fraction*(x1-x0)/mask.width,.40*(y1-y0)/mask.height)
    mask=mask.resize((max(1,round(mask.width*k)),max(1,round(mask.height*k))),Image.Resampling.LANCZOS)
    full=Image.new('L',(1024,1024)); full.paste(mask,(round(cx-mask.width/2),round(cy-mask.height/2)))
    p=np.asarray(full,dtype=np.float32)/255
    # Subtle bounded warping driven by local light gradient; alpha of banner is not resampled.
    relief=ndi.gaussian_filter(l,4); gy,gx=np.gradient(relief); Y,X=np.indices(f.shape,dtype=np.float32)
    coords=[Y+np.clip(gy*.8,-2,2),X+np.clip(gx*.8,-2,2)]
    core=p>.42
    if emblem_id and emblem_id.lower()=='e001':core=ndi.binary_closing(core,iterations=13)|core
    support=ndi.binary_fill_holes(core)
    if emblem_id and emblem_id.lower()=='e049':support=core
    back=np.clip(5.5-ndi.distance_transform_edt(~support),0,1).astype(np.float32) if outline else np.zeros_like(p)
    back=ndi.map_coordinates(back,coords,order=1,mode='constant')
    p=ndi.map_coordinates(p,coords,order=1,mode='constant')
    # Use R02 textile wear; suppress material borders and clip to textile contribution.
    patina=np.clip(wear.astype(np.float32)/255,0,1)**.55
    coverage=np.divide(f,a,out=np.zeros_like(f),where=a>0)*np.clip(1-t/np.maximum(f,1),0,1)
    q=l/128; sh=np.minimum(q,1)**.90; hi=np.maximum(q-1,0)
    def shade(color):
        c=np.array(ImageColor.getrgb(color),dtype=np.float32)
        return np.clip(c*sh[:,:,None]+(255-c)*(.40*hi[:,:,None]),0,255)
    # Recover the underlying textile contribution without altering fixed hardware.
    ha=h[:,:,3].astype(np.float32)
    textile=np.divide(arr[:,:,:3].astype(np.float32)*a[:,:,None]-h[:,:,:3]*ha[:,:,None],f[:,:,None],out=np.zeros_like(arr[:,:,:3],dtype=np.float32),where=f[:,:,None]>0)
    textile=np.clip(textile,0,255)
    micro=l-ndi.gaussian_filter(l,1.2)
    strength=np.clip(.96+.004*micro,.79,.99)*patina*np.clip(1-t/np.maximum(f,1),0,1)
    if outline:
        edge=back; mix=back*strength
        textile=textile*(1-mix[:,:,None])+shade(outline)*mix[:,:,None]
    mix=p*strength; textile=textile*(1-mix[:,:,None])+shade(ink)*mix[:,:,None]
    rgb=np.divide(textile*f[:,:,None]+h[:,:,:3]*ha[:,:,None],a[:,:,None],out=np.zeros_like(textile),where=a[:,:,None]>0)
    touched=(p>0) if not outline else (edge>0)
    affected=(touched|(p>0))&(coverage>0)
    arr[affected,:3]=np.rint(np.clip(rgb,0,255))[affected].astype(np.uint8)
    assert np.array_equal(arr[:,:,3],orig[:,:,3]) and np.array_equal(arr[f==0],orig[f==0])
    return Image.fromarray(arr), affected
