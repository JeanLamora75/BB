"""WM-UX03.1 — first painted water and shore study over approved R3 land."""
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

MANIFEST = "scripts/world/v2/manifests/wm-ux03-water-r1.json"


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def noise(rng, shape, size):
    a=rng.uniform(-1,1,shape).astype(np.float32)
    return np.array(Image.fromarray(a).resize(size,Image.Resampling.BICUBIC),dtype=np.float32)


def water_image(land, spec):
    w,h=land.size
    rng=np.random.default_rng(spec["seed"])
    land_bool=np.asarray(land)>0
    # Distance approximation via successive square dilations, then smooth.
    # This is a visual shore-proximity field, not measured bathymetry.
    width=spec["shoreWidthPx"]
    d=np.full((h,w),width,dtype=np.float32)
    expanded=land
    for r in range(4,width+1,4):
        expanded=expanded.filter(ImageFilter.MaxFilter(9))
        hit=(np.asarray(expanded)>0)&(d==width)
        d[hit]=r
    d[land_bool]=0
    dist=np.array(Image.fromarray(np.uint8(d/width*255)).filter(ImageFilter.GaussianBlur(2.2)),dtype=np.float32)/255
    n1=noise(rng,(7,8),(w,h))
    n2=noise(rng,(22,26),(w,h))
    n3=noise(rng,(73,89),(w,h))
    n4=noise(rng,(240,300),(w,h))
    c=spec["colors"]
    deep=np.array(c["deep"],np.float32)
    op=np.array(c["open"],np.float32)
    shallow=np.array(c["shallow"],np.float32)
    edge=np.array(c["edge"],np.float32)
    f=np.clip(.48+.30*n1+.13*n2,0,1)
    ocean=deep+(op-deep)*f[...,None]
    near=np.clip(1-dist,0,1)**1.45
    rgb=ocean+(shallow-ocean)*near[...,None]
    rim=np.exp(-((dist-.045)/.038)**2)*.40
    rgb+=(edge-rgb)*rim[...,None]
    rgb+=(3.8*n2+2.7*n3+1.6*n4)[...,None]
    base=Image.fromarray(np.uint8(np.rint(rgb).clip(0,255)),"RGB").convert("RGBA")
    # Fine, scattered brush marks: no uniform repeating wave icon or grid.
    strokes=Image.new("RGBA",(w,h))
    draw=ImageDraw.Draw(strokes)
    for _ in range(13500):
        x=int(rng.integers(0,w));y=int(rng.integers(0,h))
        if land_bool[y,x] or dist[y,x]<.22:
            continue
        if rng.random()>.62+.25*n2[y,x]:
            continue
        length=float(rng.uniform(8,29)); angle=float(rng.uniform(-.24,.24))
        amp=float(rng.uniform(1,3))
        pts=[(x+t*length,y+t*length*angle-amp*np.sin(np.pi*t)) for t in (0,.25,.5,.75,1)]
        col=(159,187,188,int(rng.integers(12,40))) if rng.random()<.70 else (17,47,63,int(rng.integers(9,27)))
        draw.line(pts,fill=col,width=1)
    strokes=strokes.filter(ImageFilter.GaussianBlur(.35))
    base=Image.alpha_composite(base,strokes)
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
    out.save(output/"water-pilot-r1.png")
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
        "notes":"Procedural water pigment and shore-proximity test only. No classification of sea, lake or river; no modification of land or geometry."
    },indent=2)+"\n",encoding="utf-8")


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",default=".")
    p.add_argument("--commit",required=True)
    p.add_argument("--output",required=True)
    a=p.parse_args()
    produce(a.root,a.commit,a.output)
