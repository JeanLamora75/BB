"""WM-UX03.1 — second painted ocean study over approved R3 land."""
import argparse
import hashlib
import json
from pathlib import Path
import tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, __version__ as pillow_version
from scripts.world.v2.ter01 import exact_commit
from scripts.portraits.v2.resolver import _json_blob
from scripts.world.v2.terrain_pilot_r3 import produce as terrain_produce

MANIFEST = "scripts/world/v2/manifests/wm-ux03-water-r2.json"


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def noise(rng, shape, size):
    a=rng.uniform(-1,1,shape).astype(np.float32)
    return np.array(Image.fromarray(a).resize(size,Image.Resampling.BICUBIC),dtype=np.float32)


def water_image(land, spec):
    w,h=land.size
    rng=np.random.default_rng(spec["seed"])
    land_bool=np.asarray(land)>0
    width=spec["shoreWidthPx"]
    d=np.full((h,w),width,dtype=np.float32)
    expanded=land
    for r in range(4,width+1,4):
        expanded=expanded.filter(ImageFilter.MaxFilter(9))
        hit=(np.asarray(expanded)>0)&(d==width)
        d[hit]=r
    d[land_bool]=0
    dist=np.array(Image.fromarray(np.uint8(d/width*255)).filter(ImageFilter.GaussianBlur(2.2)),dtype=np.float32)/255
    n1=noise(rng,(5,7),(w,h))
    n2=noise(rng,(13,19),(w,h))
    n3=noise(rng,(38,47),(w,h))
    n4=noise(rng,(100,140),(w,h))
    grain=noise(rng,(470,480),(w,h))
    y=np.arange(h,dtype=np.float32)[:,None]
    x=np.arange(w,dtype=np.float32)[None,:]
    # Warped, broken ribbons of pigment, not actual oceanographic currents.
    flow=y+42*n1+18*n2+13*np.sin(x/210+y/360)
    ribbon=np.sin(flow/17+1.4*n3)
    swell=np.sin(flow/44+.7*n2)
    ripple=np.sin(flow/3.9+1.2*n4)
    c=spec["colors"]
    deep=np.array(c["deep"],np.float32)
    op=np.array(c["open"],np.float32)
    shallow=np.array(c["shallow"],np.float32)
    edge=np.array(c["edge"],np.float32)
    f=np.clip(.49+.38*n1+.19*n2+.065*swell,0,1)
    ocean=deep+(op-deep)*f[...,None]
    near=np.clip(1-dist/(.88+.20*n2),0,1)**1.55
    rgb=ocean+(shallow-ocean)*near[...,None]
    # Break the uniform shore glow, but leave detailed coastal work for WM-UX03.2.
    rim=np.exp(-((dist-.045)/.038)**2)*np.clip(.11+.12*n3,0,.24)
    rgb+=(edge-rgb)*rim[...,None]
    gate=np.clip(.45+.42*n2+.25*n3,0,1)
    pigment=(5.5*n2+3.1*n3+1.7*n4+1.3*grain+3.8*ribbon*gate+2.2*ripple*gate)
    rgb+=pigment[...,None]*np.array([.78,1,1.10],np.float32)
    base=Image.fromarray(np.uint8(np.rint(rgb).clip(0,255)),"RGB").convert("RGBA")
    strokes=Image.new("RGBA",(w,h))
    draw=ImageDraw.Draw(strokes)
    # Local groups of curved strokes, varying heading, length and density.
    for _ in range(26000):
        px=int(rng.integers(0,w));py=int(rng.integers(0,h))
        if land_bool[py,px] or dist[py,px]<.15:
            continue
        if rng.random()>.25+.65*gate[py,px]:
            continue
        length=float(rng.uniform(7,38))
        if rng.random()<.13:
            length*=1.6
        angle=float(.28*n1[py,px]+.22*n2[py,px]+rng.uniform(-.17,.17))
        amp=float(rng.uniform(1,5))
        pts=[(px+t*length,py+t*length*angle-amp*np.sin(np.pi*t)) for t in (0,.2,.4,.6,.8,1)]
        if rng.random()<.74:
            col=(158,190,192,int(rng.integers(20,66)*(.65+.35*gate[py,px])))
        else:
            col=(13,36,55,int(rng.integers(16,45)))
        draw.line(pts,fill=col,width=1 if length<35 else 2)
    base=Image.alpha_composite(base,strokes.filter(ImageFilter.GaussianBlur(.35)))
    return base


def produce(root, commit, output):
    exact_commit(root,commit)
    m=_json_blob(root,commit,MANIFEST)
    exact_commit(root,m["sourceCommit"])
    exact_commit(root,m["terrainExecutionCommit"])
    output=Path(output)
    if output.exists():
        raise FileExistsError(output)
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)/"r3"
        terrain_produce(root,m["terrainExecutionCommit"],folder)
        if digest(folder/"pilot-terrain.png")!=m["terrainSha256"] or digest(folder/"pilot-land-mask.png")!=m["maskSha256"]:
            raise ValueError("Approved R3 hash mismatch")
        with Image.open(folder/"pilot-terrain.png") as im:
            terrain=im.convert("RGBA")
        with Image.open(folder/"pilot-land-mask.png") as im:
            land=im.convert("L")
        evidence=json.loads((folder/"composition-evidence.json").read_text())
    assert evidence["sourceCommit"]==m["sourceCommit"]
    assert evidence["manifestPath"]==m["terrainManifest"]
    assert terrain.size==land.size==(1860,1800)
    assert set(np.unique(np.asarray(land)))=={0,255}
    water=water_image(land,m)
    out=water.copy()
    out.paste(terrain,(0,0),land)
    orig=np.asarray(terrain); result=np.asarray(out); lm=np.asarray(land)>0
    assert np.array_equal(result[lm],orig[lm])
    assert out.getchannel("A").getextrema()==(255,255)
    output.mkdir()
    out.save(output/"water-pilot-r2.png")
    land.save(output/"land-mask.png")
    terrain.save(output/"terrain-r3-reference.png")
    # Native-pixel crop includes the interior channel and shore.
    out.crop((650,540,1580,1440)).save(output/"shore-detail.png")
    hashes={p.name:digest(p) for p in output.glob("*.png")}
    (output/"composition-evidence.json").write_text(json.dumps({
        "pipeline":m["pipeline"],"executionCommit":commit,"sourceCommit":m["sourceCommit"],
        "terrainExecutionCommit":m["terrainExecutionCommit"],"manifestPath":MANIFEST,
        "terrainManifest":m["terrainManifest"],"inputs":evidence["inputs"],
        "size":list(out.size),"landPixels":int(lm.sum()),"waterPixels":int((~lm).sum()),
        "landPixelsUnchanged":True,"outputsSha256":hashes,"pillowVersion":pillow_version,
        "numpyVersion":np.__version__,"artisticStatus":"PENDING_HUMAN","compatibilityStatus":"PENDING",
        "notes":"R2 static current-like pigment ribbons and varied brush marks; shore-proximity test only. No classification of sea, lake or river; no modification of land or geometry."
    },indent=2)+"\n",encoding="utf-8")


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",default=".")
    p.add_argument("--commit",required=True)
    p.add_argument("--output",required=True)
    a=p.parse_args()
    produce(a.root,a.commit,a.output)
