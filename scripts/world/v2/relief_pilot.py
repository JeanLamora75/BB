"""WM-UX04.1: exploratory relief/forest overlays from pinned BB artwork."""
import argparse, hashlib, io, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageEnhance, ImageOps, __version__ as pillow_version
from scripts.world.v2.ter01 import exact_commit
from scripts.portraits.v2.resolver import _blob, _json_blob

MANIFEST="scripts/world/v2/manifests/wm-ux04-pilot.json"

def sha(data):
    return hashlib.sha256(data).hexdigest()

def noise(rng,shape,size):
    return np.asarray(Image.fromarray(rng.uniform(-1,1,shape).astype(np.float32)).resize(size,Image.Resampling.BICUBIC),dtype=np.float32)

def geometry(root,m):
    raw=_blob(root,m["geometryCommit"],m["geometryPath"])
    geo=json.loads(raw.decode("utf-8").split("export const pilot = ",1)[1].split(";",1)[0])
    x0,y0,x1,y1=m["bounds"]; d=m["pixelsPerUnit"]
    w,h=(x1-x0)*d,(y1-y0)*d
    def point(p): return ((p["x"]-x0)*d,(p["y"]-y0)*d)
    land=Image.new("1",(w,h))
    for surface in geo["surfaces"]:
        rings=surface["rings"]; pts=[p for ring in rings for p in ring]
        if max(p["x"] for p in pts)<x0 or min(p["x"] for p in pts)>x1 or max(p["y"] for p in pts)<y0 or min(p["y"] for p in pts)>y1: continue
        shape=Image.new("1",(w,h))
        for ring in rings:
            one=Image.new("1",(w,h)); ImageDraw.Draw(one).polygon([point(p) for p in ring],fill=1)
            shape=ImageChops.logical_xor(shape,one)
        land=ImageChops.logical_or(land,shape)
    anchors=[point(p) for p in geo["destinations"] if x0<=p["x"]<x1 and y0<=p["y"]<y1]
    return land.convert("L"),anchors,sha(raw)

def clipped(im,mask):
    im.putalpha(ImageChops.multiply(im.getchannel("A"),mask))
    return im

def produce(root,commit,output):
    exact_commit(root,commit)
    m=_json_blob(root,commit,MANIFEST)
    cat=_json_blob(root,commit,m["catalogue"])
    exact_commit(root,m["geometryCommit"]); exact_commit(root,cat["sourceCommit"])
    output=Path(output); output.mkdir(exist_ok=False)
    land,anchors,geometry_hash=geometry(root,m)
    land.save(output/"land-mask.png")
    assert sha((output/"land-mask.png").read_bytes())==m["landMaskSha256"]
    w,h=land.size; lm=np.asarray(land)>0
    sprites={}; evidence=[]
    sheet=Image.new("RGB",(900,600),(188,181,160)); draw=ImageDraw.Draw(sheet)
    for i,res in enumerate(cat["resources"]):
        data=_blob(root,cat["sourceCommit"],res["path"])
        assert hashlib.sha1(("blob "+str(len(data))+"\0").encode()+data).hexdigest()==res["gitBlobSha"]
        with Image.open(io.BytesIO(data)) as original:
            assert original.format=="PNG"
            raw=original.convert("RGBA")
            original.load()
        alpha=raw.getchannel("A")
        bbox=alpha.point(lambda x:255 if x>20 else 0).getbbox()
        assert bbox and alpha.getextrema()[0]<255
        sprite=raw.crop(bbox); sprites[res["id"]]=sprite
        item=dict(res,sha256=sha(data),size=list(raw.size),alphaExtrema=list(alpha.getextrema()),trimmedSize=list(sprite.size))
        evidence.append(item)
        preview=sprite.copy(); preview.thumbnail((270,255),Image.Resampling.LANCZOS)
        x=(i%3)*300; y=(i//3)*300
        sheet.paste(preview,(x+(300-preview.width)//2,y+20+(255-preview.height)//2),preview)
        draw.text((x+12,y+10),res["id"],fill=(35,35,28))
    sheet.save(output/"source-sheet.jpg",quality=92)
    rng=np.random.default_rng(m["seed"])
    x=np.arange(w,dtype=np.float32)[None,:]/w; y=np.arange(h,dtype=np.float32)[:,None]/h
    height=np.zeros((h,w),np.float32)
    for c in m["clusters"]:
        if c["kind"]!="mountain": continue
        cx,cy=c["center"]; sx,sy=c["spread"]
        height+=np.exp(-.5*(((x-cx)/(sx*1.65))**2+((y-cy)/(sy*1.5))**2))
    height+=.35*np.maximum(0,noise(rng,(20,20),(w,h)))*np.clip(height,0,1)
    gy,gx=np.gradient(height)
    slope=np.clip((gx+gy)*100,-1,1)
    # Low foothill shading on land only, with soft edges and no new geography.
    tone=np.where(slope[...,None]>0,np.array([231,213,163]),np.array([49,53,43]))
    tone=np.broadcast_to(tone,(h,w,3))
    a=np.uint8(np.clip(np.abs(slope)*np.clip(height,0,1)*90,0,90))
    hills=clipped(Image.fromarray(np.dstack((tone.astype(np.uint8),a)),"RGBA"),land)
    hills.save(output/"layer-hills.png")
    layers={k:Image.new("RGBA",(w,h)) for k in ("mountain","forest")}
    shadow=Image.new("RGBA",(w,h))
    placed=[]
    # Sort sprites by foot position for a coherent painterly overlap.
    jobs=[]
    for c in m["clusters"]:
        for _ in range(c["count"]):
            px=int(np.clip(rng.normal(c["center"][0],c["spread"][0]),.06,.94)*w)
            py=int(np.clip(rng.normal(c["center"][1],c["spread"][1]),.06,.94)*h)
            width=int(rng.integers(*c["width"]))
            choices=[k for k in sprites if k.startswith("M" if c["kind"]=="mountain" else "F")]
            jobs.append((py,px,width,c["kind"],choices[int(rng.integers(0,len(choices)))]))
    for py,px,width,kind,key in sorted(jobs):
        sprite=sprites[key]
        img=sprite.resize((width,max(1,round(sprite.height*width/sprite.width))),Image.Resampling.LANCZOS)
        if rng.random()<.5: img=ImageOps.mirror(img)
        # Keep original silhouette and locally tune chroma only.
        a=img.getchannel("A")
        rgb=ImageEnhance.Color(img.convert("RGB")).enhance(.84 if kind=="mountain" else .91)
        img=rgb.convert("RGBA"); img.putalpha(a)
        x0=px-img.width//2; y0=py-img.height
        if x0<0 or y0<0 or x0+img.width>w or py>h: continue
        aa=np.asarray(a,dtype=np.float32)
        inside=lm[y0:py,x0:x0+img.width]
        if float((aa*inside).sum()/max(1,aa.sum()))<.985: continue
        # Reserve a small clear area for existing destinations.
        if any(x0-10<ax<x0+img.width+10 and y0-10<ay<py+12 for ax,ay in anchors): continue
        s=Image.new("RGBA",(img.width+40,48)); d=ImageDraw.Draw(s)
        d.ellipse((17,12,img.width+22,39),fill=(34,38,26,80 if kind=="mountain" else 60))
        shadow.alpha_composite(s.filter(ImageFilter.GaussianBlur(10)),(x0-20,py-25))
        layers[kind].alpha_composite(img,(x0,y0))
        placed.append({"id":key,"kind":kind,"anchor":[px,py],"renderSize":list(img.size)})
    assert any(p["kind"]=="mountain" for p in placed) and any(p["kind"]=="forest" for p in placed)
    for name,im in [("shadow",shadow),*layers.items()]:
        clipped(im,land).save(output/("layer-"+name+".png"))
    overlay=Image.new("RGBA",(w,h))
    for name in ("hills","shadow","mountain","forest"):
        with Image.open(output/("layer-"+name+".png")) as im: overlay=Image.alpha_composite(overlay,im)
    assert not np.any((np.asarray(overlay)[:,:,3]>0)&~lm)
    overlay.save(output/"relief-overlay.png")
    hashes={p.name:sha(p.read_bytes()) for p in output.iterdir() if p.is_file()}
    (output/"composition-evidence.json").write_text(json.dumps({"pipeline":m["pipeline"],"executionCommit":commit,"geometryCommit":m["geometryCommit"],"sourceCommit":cat["sourceCommit"],"manifestPath":MANIFEST,"cataloguePath":m["catalogue"],"geometrySha256":geometry_hash,"sources":evidence,"placed":placed,"size":[w,h],"outputsSha256":hashes,"pillowVersion":pillow_version,"numpyVersion":np.__version__,"artisticStatus":"PENDING_HUMAN","notes":"Overlay only, no altitude data. Final composition over locally approved inland R2 reviewed separately."},indent=2)+"\n")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__); p.add_argument("--root",default="."); p.add_argument("--commit",required=True); p.add_argument("--output",required=True)
    a=p.parse_args(); produce(a.root,a.commit,a.output)
