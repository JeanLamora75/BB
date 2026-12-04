"""Portrait Lab candidate only: contrast-normalized three-stop hair tint."""
from PIL import Image, ImageChops
ALGORITHM = "lab-hair-three-stop-v2"

def tint(layer, mask, stops):
    if layer.mode != "RGBA" or layer.size != (512,512) or mask.mode != "L" or mask.size != layer.size:
        raise ValueError("Invalid chromatic resource")
    alpha=layer.getchannel("A")
    support=ImageChops.darker(mask,alpha).point([0]+[255]*255)
    if not support.getbbox():
        raise ValueError("Empty chromatic support")
    if len(stops)!=3 or any(len(c)!=3 or any(type(v)!=int or not 0<=v<=255 for v in c) for c in stops):
        raise ValueError("Invalid palette stops")
    lum=layer.convert("L")
    # Prefer opaque pixels for robust texture normalization; retain faint strands.
    sample=ImageChops.multiply(support,alpha.point([0]*128+[255]*128))
    if not sample.getbbox(): sample=support
    hist=lum.histogram(mask=sample)
    count=sum(hist)
    def quantile(q):
        target=max(1,count*q); acc=0
        for i,n in enumerate(hist):
            acc+=n
            if acc>=target: return i
        return 255
    low,mid,high=(quantile(q) for q in (.05,.5,.95))
    # A flat dark asset still maps to the palette base, not black.
    lo=max(8,mid-low); hi=max(8,high-mid)
    tables=[[] for _ in range(3)]
    for i in range(256):
        a,b,t=(stops[0],stops[1],max(0,1+(i-mid)/lo)) if i<=mid else (stops[1],stops[2],min(1,(i-mid)/hi))
        for k in range(3): tables[k].append(round(a[k]+(b[k]-a[k])*t))
    mapped=Image.merge("RGB",tuple(lum.point(table) for table in tables))
    out=Image.composite(mapped,layer.convert("RGB"),support).convert("RGBA")
    out.putalpha(alpha)
    if any(ImageChops.multiply(ch,ImageChops.invert(support)).getbbox() for ch in ImageChops.difference(layer,out).split()):
        raise ValueError("Outside support changed")
    return out
