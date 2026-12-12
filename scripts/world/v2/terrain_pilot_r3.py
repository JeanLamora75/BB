"""WM-UX02.4 first geographic material study, not a runtime map."""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFilter, ImageOps, __version__ as pillow_version
from scripts.world.v2.ter01 import exact_commit, resolve_terrain
from scripts.portraits.v2.resolver import _blob, _json_blob

MANIFEST = "scripts/world/v2/manifests/wm-ux02-pilot-r3.json"


def noise(rng, shape, size):
    a = rng.uniform(-1,1,shape).astype(np.float32)
    return np.array(Image.fromarray(a).resize(size,Image.Resampling.BICUBIC),dtype=np.float32)


def terrain_plane(image,w,h,phase,n):
    # Smaller apparent detail scale; the original V2 source is never altered.
    stride=n-72
    base=image.convert("RGB").resize((n,n),Image.Resampling.LANCZOS)
    variants=[np.asarray(im,dtype=np.float32) for im in (base,ImageOps.mirror(base),ImageOps.flip(base),ImageOps.flip(ImageOps.mirror(base)))]
    rng=np.random.default_rng(9000+phase)
    acc=np.zeros((h,w,3),np.float32)
    weights=np.zeros((h,w),np.float32)
    ramp=np.ones(n,np.float32)
    t=np.linspace(0,1,n-stride,dtype=np.float32)
    t=t*t*(3-2*t)
    ramp[:n-stride]=t
    ramp[stride:]=t[::-1]
    window=ramp[:,None]*ramp[None,:]
    for row,y in enumerate(range(-stride,h,stride)):
        for x in range(-stride-((row*193+phase)%stride),w,stride):
            x0,y0=max(0,x),max(0,y)
            x1,y1=min(w,x+n),min(h,y+n)
            if x1<=x0 or y1<=y0:
                continue
            tile=variants[int(rng.integers(0,4))]
            tx,ty=x0-x,y0-y
            ww=window[ty:ty+y1-y0,tx:tx+x1-x0]
            acc[y0:y1,x0:x1]+=tile[ty:ty+y1-y0,tx:tx+x1-x0]*ww[...,None]
            weights[y0:y1,x0:x1]+=ww
    assert np.min(weights)>0
    return np.rint(acc/weights[...,None]).clip(0,255).astype(np.uint8)


def produce(root,commit,output):
    exact_commit(root,commit)
    m=_json_blob(root,commit,MANIFEST)
    source=m["sourceCommit"]
    exact_commit(root,source)
    raw=_blob(root,source,m["geometryPath"])
    geo=json.loads(raw.decode("utf-8").split("export const pilot = ",1)[1].split(";",1)[0])
    x0,y0,x1,y1=m["bounds"]
    density=m["pixelsPerUnit"]
    w,h=(x1-x0)*density,(y1-y0)*density
    assert (w,h)==(1860,1800)
    rng=np.random.default_rng(m["seed"])
    x=x0+(np.arange(w,dtype=np.float32)[None,:]+.5)/density
    y=y0+(np.arange(h,dtype=np.float32)[:,None]+.5)/density
    def point(p):
        return ((p["x"]-x0)*density,(p["y"]-y0)*density)
    land=Image.new("1",(w,h))
    included=[]
    for surface in geo["surfaces"]:
        rings=surface["rings"]
        pts=[p for ring in rings for p in ring]
        if max(p["x"] for p in pts)<x0 or min(p["x"] for p in pts)>x1 or max(p["y"] for p in pts)<y0 or min(p["y"] for p in pts)>y1:
            continue
        shape=Image.new("1",(w,h))
        for ring in rings:
            one=Image.new("1",(w,h))
            ImageDraw.Draw(one).polygon([point(p) for p in ring],fill=1)
            shape=ImageChops.logical_xor(shape,one)
        if shape.getbbox():
            land=ImageChops.logical_or(land,shape)
            included.append(surface)
    scores=[]
    materials=m["materials"]
    xn=(x-x0)/(x1-x0)
    yn=(y-y0)/(y1-y0)
    # Independent landscape fields, not tied to administrative polygons.
    for i,k in enumerate(materials):
        score=np.maximum.reduce([amp*np.exp(-.5*(((xn-cx)/sx)**2+((yn-cy)/sy)**2)) for cx,cy,sx,sy,amp in m["controls"][k]])
        score+=.24*noise(rng,(11,12),(w,h))+.14*noise(rng,(26,28),(w,h))+.045*noise(rng,(58,62),(w,h))
        if i==0:
            score+=.12
        if i==2:
            score-=.14
        scores.append(score)
    scores=np.stack(scores)
    winner=np.argmax(scores,axis=0)
    # Strong preference for the dominant material; blend only near competition.
    weights=np.exp((scores-scores.max(axis=0))/.065)
    weights/=weights.sum(axis=0)
    rgb=np.zeros((h,w,3),np.float32)
    total=np.zeros((h,w),np.float32)
    inputs={}
    land_array=np.asarray(land)
    counts={}
    for i,k in enumerate(materials):
        mf,cat,data,image=resolve_terrain(root,source,k)
        inputs[k]={"catalogue":cat,"manifest":mf,"sha256":hashlib.sha256(data).hexdigest()}
        plane=terrain_plane(image,w,h,i*137,m["tileSize"][k])
        alpha=np.asarray(Image.fromarray(np.uint8(np.rint(weights[i]*255))).filter(ImageFilter.GaussianBlur(radius=2.5)),dtype=np.float32)/255
        rgb+=plane*alpha[...,None]
        total+=alpha
        counts[k]=int(np.count_nonzero((winner==i)&land_array))
    assert np.min(total)>0 and all(v>0 for v in counts.values())
    assert counts["TER03-A"]/np.count_nonzero(land_array)<.30
    # Subtle broad pigment variation, not simulated relief.
    tone=1+.07*noise(rng,(7,8),(w,h))+.025*noise(rng,(24,26),(w,h))
    material=Image.fromarray(np.rint(rgb/total[...,None]*tone[...,None]).clip(0,255).astype(np.uint8)).convert("RGBA")
    # Placeholder background only. Ocean treatment is deferred to WM-UX03.
    background=Image.new("RGBA",(w,h),(61,99,113,255))
    background.paste(material,(0,0),land.convert("L"))
    assert background.getchannel("A").getextrema()==(255,255)
    output=Path(output)
    output.mkdir(exist_ok=False)
    background.save(output/"pilot-terrain.png")
    land.convert("L").save(output/"pilot-land-mask.png")
    diagnostic=background.copy()
    d=ImageDraw.Draw(diagnostic)
    for surface in included:
        for ring in surface["rings"]:
            pp=[point(p) for p in ring]
            d.line(pp+pp[:1],fill=(230,212,168,255),width=2)
    for p in geo["destinations"]:
        if x0<=p["x"]<x1 and y0<=p["y"]<y1:
            px,py=point(p)
            d.ellipse((px-4,py-4,px+4,py+4),fill=(255,240,180,255),outline=(50,38,25,255),width=1)
            d.text((px+6,py-7),p["americanName"],fill=(255,248,213,255),stroke_width=1,stroke_fill=(40,35,27,255))
    diagnostic.save(output/"pilot-repere.png")
    outputs={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in output.glob("*.png")}
    evidence={"pipeline":m["pipeline"],"executionCommit":commit,"sourceCommit":source,"manifestPath":MANIFEST,
              "geometrySha256":hashlib.sha256(raw).hexdigest(),"size":[w,h],"bounds":m["bounds"],"pixelsPerUnit":density,
              "inputs":inputs,"visibleTerritories":sorted(set(s["territoryId"] for s in included)),
              "landPixels":int(np.count_nonzero(land_array)),"dominantMaterialPixels":counts,"outputsSha256":outputs,
              "pillowVersion":pillow_version,"numpyVersion":np.__version__,"artisticStatus":"PENDING_HUMAN",
              "compatibilityStatus":"PENDING","tileSize":m["tileSize"],"notes":"R3 illustrative biome controls, not climate data. Source tiles reduced in render only, staggered and reflected. Localized blending; subtle pigment variation. Background placeholder; diagnostic anchors only."}
    (output/"composition-evidence.json").write_text(json.dumps(evidence,indent=2)+"\n",encoding="utf-8")


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",default=".")
    p.add_argument("--commit",required=True)
    p.add_argument("--output",required=True)
    a=p.parse_args()
    produce(a.root,a.commit,a.output)
