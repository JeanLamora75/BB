"""WM-UX03.2 — painted coastal layers over immutable ocean R2 and R3."""
import argparse
import hashlib
import json
from pathlib import Path
import tempfile
import numpy as np
from PIL import Image, ImageFilter, __version__ as pillow_version
from scripts.world.v2.ter01 import exact_commit, resolve_terrain
from scripts.portraits.v2.resolver import _json_blob
from scripts.world.v2.water_pilot_r2 import produce as water_produce
from scripts.world.v2.terrain_pilot_r3 import terrain_plane

MANIFEST="scripts/world/v2/manifests/wm-ux03-coasts-r2.json"


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def smooth(t):
    t=np.clip(t,0,1)
    return t*t*(3-2*t)


def noise(rng,shape,size):
    return np.asarray(Image.fromarray(rng.uniform(-1,1,shape).astype(np.float32)).resize(size,Image.Resampling.BICUBIC),dtype=np.float32)


def blur(a,r):
    return np.asarray(Image.fromarray(np.uint8(np.rint(np.clip(a,0,1)*255))).filter(ImageFilter.GaussianBlur(r)),dtype=np.float32)/255


def distance(mask,limit):
    # Approximate shore proximity by Pillow dilation, not physical distance.
    im=Image.fromarray(np.uint8(mask)*255)
    d=np.full(mask.shape,limit+2,np.float32)
    d[mask]=0
    for r in range(2,limit+1,2):
        im=im.filter(ImageFilter.MaxFilter(5))
        hit=(np.asarray(im)>0)&(d>limit)
        d[hit]=r
    return np.minimum(d,limit)


def layer(color,alpha):
    return Image.fromarray(np.dstack((np.uint8(np.rint(np.clip(color,0,255))),np.uint8(np.rint(np.clip(alpha,0,1)*255)))),"RGBA")


def compose(base,land,rock,arid,m):
    w,h=base.size
    lm=np.asarray(land)>0
    wm=~lm
    dl=distance(wm,m["maxLandPx"])
    dw=distance(lm,m["maxWaterPx"])
    rng=np.random.default_rng(m["seed"])
    n1=noise(rng,(11,13),(w,h))
    n2=noise(rng,(29,35),(w,h))
    n3=noise(rng,(91,112),(w,h))
    n4=noise(rng,(320,380),(w,h))
    x=np.arange(w,dtype=np.float32)[None,:]/w
    rgb=np.asarray(base.convert("RGB"),dtype=np.float32)
    # Shore type is a visual heuristic, not a geographical classification.
    green=np.clip((rgb[:,:,1]-rgb[:,:,0]+25)/75,0,1)
    light=np.mean(rgb,axis=2)/255
    warm=np.clip((rgb[:,:,0]-rgb[:,:,2])/125,0,1)
    score=.60*light+.20*warm+.08*green+.23*n1+.10*n2-.34
    weight=blur(lm.astype(np.float32),13)
    beach=blur(np.clip(.5+2.6*score,0,1)*lm,13)/np.maximum(weight,.004)
    beach=smooth((beach-.20)/.60)
    # Variable-width beaches, interrupted by exposed rock.
    sand_width=np.clip(19+10*n1+7*n2,7,32)
    rock_width=np.clip(13+6*n1+5*n3,5,24)
    sa=smooth((sand_width-dl)/7)*beach*lm
    ra=smooth((rock_width-dl)/5)*(1-beach)*lm
    sand_plane=terrain_plane(arid,w,h,477,384).astype(np.float32)
    rock_plane=terrain_plane(rock,w,h,793,352).astype(np.float32)
    sand_lum=np.mean(sand_plane,axis=2)
    rock_lum=np.mean(rock_plane,axis=2)
    sand=np.array([217,188,135],np.float32)+(sand_lum-130)[...,None]*.37+(9*n3+4*n4)[...,None]
    wet=np.exp(-((dl-2)/4.5)**2)
    sand-=wet[...,None]*np.array([35,32,25],np.float32)
    # Textured rocky ledge, directional shading on existing land only.
    gy,gx=np.gradient(np.asarray(Image.fromarray(np.uint8(dl/m["maxLandPx"]*255)).filter(ImageFilter.GaussianBlur(1.3)),dtype=np.float32))
    shade=np.clip((gx+gy)*.65,-19,19)
    cliff=.67*rock_plane+.33*np.array([129,119,102],np.float32)
    cliff+=(shade+9*n3+4*n4)[...,None]
    cliff-=np.exp(-((dl-2)/3.3)**2)[...,None]*20
    cliff+=np.exp(-((dl-(rock_width*.72))/2.1)**2)[...,None]*13
    # Turquoise shelves vary in width, no change to the actual land/water split.
    shelf_width=np.clip(28+12*n1+6*n2,10,46)
    shelf=smooth((shelf_width-dw)/shelf_width)*wm
    aqua=np.array([55,139,145],np.float32)+(8*n2+6*n3+2*n4)[...,None]
    aqua+=beach[...,None]*np.array([13,15,7],np.float32)
    shelf_alpha=shelf*(.70+.18*beach)
    # Foam only on a western exposure proxy within this illustrative crop.
    # This gate is not an ocean/river/lake classification.
    exposure=smooth((m["westernExposureLimit"]-x)/.13)
    broad=blur(wm.astype(np.float32),35)
    exposure=exposure*smooth((broad-.27)/.45)
    gate=smooth((.42+.45*n2+.30*n3-.23)/.42)
    a=np.exp(-((dw-(3.5+1.6*n3))/1.8)**2)
    b=np.exp(-((dw-(10+3*n2+2*n3))/2.0)**2)
    c=np.exp(-((dw-(19+5*n2+2*n3))/2.3)**2)
    foam=np.clip((.83*a+.38*b+.17*c)*exposure*gate*(.55+.45*(1-beach)),0,1)*wm
    foam*=smooth((m["maxWaterPx"]-dw)/5)
    foam_color=np.broadcast_to(np.array([231,240,222],np.float32),(h,w,3))
    layers={"sand":layer(sand,sa),"rock":layer(cliff,ra),"shelf":layer(aqua,shelf_alpha),"foam":layer(foam_color,foam)}
    out=base.copy()
    for im in layers.values():
        out=Image.alpha_composite(out,im)
    changed=np.any(np.asarray(out)!=np.asarray(base),axis=2)
    allowed=(lm&(dl<m["maxLandPx"]))|(wm&(dw<m["maxWaterPx"]))
    assert not np.any(changed&~allowed)
    assert np.all(np.asarray(out)[:,:,3]==255)
    for k in ("sand","rock"):
        assert not np.any((np.asarray(layers[k])[:,:,3]>0)&wm)
    for k in ("shelf","foam"):
        assert not np.any((np.asarray(layers[k])[:,:,3]>0)&lm)
    return out,layers,{"landChanged":int(np.count_nonzero(changed&lm)),"waterChanged":int(np.count_nonzero(changed&wm)),"outsideBandChanged":int(np.count_nonzero(changed&~allowed)),"landPixels":int(lm.sum()),"waterPixels":int(wm.sum())}


def produce(root,commit,output):
    exact_commit(root,commit)
    m=_json_blob(root,commit,MANIFEST)
    exact_commit(root,m["sourceCommit"])
    exact_commit(root,m["waterExecutionCommit"])
    output=Path(output)
    if output.exists():
        raise FileExistsError(output)
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)/"water"
        water_produce(root,m["waterExecutionCommit"],folder)
        for name,key in (("water-pilot-r2.png","waterSha256"),("land-mask.png","maskSha256"),("terrain-r3-reference.png","terrainSha256")):
            if digest(folder/name)!=m[key]:
                raise ValueError("Approved source hash mismatch: "+name)
        with Image.open(folder/"water-pilot-r2.png") as im:
            base=im.convert("RGBA")
        with Image.open(folder/"land-mask.png") as im:
            land=im.convert("L")
        evidence=json.loads((folder/"composition-evidence.json").read_text())
    assert evidence["manifestPath"]==m["waterManifest"]
    assert evidence["sourceCommit"]==m["sourceCommit"]
    assert base.size==land.size==(1860,1800)
    assert set(np.unique(np.asarray(land)))=={0,255}
    sources={}
    images=[]
    for rev in m["materials"]:
        mf,cat,data,image=resolve_terrain(root,m["sourceCommit"],rev)
        sources[rev]={"manifest":mf,"catalogue":cat,"sha256":hashlib.sha256(data).hexdigest()}
        images.append(image)
    out,layers,counts=compose(base,land,*images,m)
    output.mkdir()
    out.save(output/"coast-r2.png")
    base.save(output/"ocean-r2-reference.png")
    land.save(output/"land-mask.png")
    for k,im in layers.items():
        im.save(output/("layer-"+k+".png"))
    out.crop((20,180,900,1160)).save(output/"west-detail.png")
    out.crop((930,820,1820,1650)).save(output/"banks-detail.png")
    hashes={p.name:digest(p) for p in output.glob("*.png")}
    (output/"composition-evidence.json").write_text(json.dumps({"pipeline":m["pipeline"],"executionCommit":commit,"sourceCommit":m["sourceCommit"],"waterExecutionCommit":m["waterExecutionCommit"],"manifestPath":MANIFEST,"inputs":sources,"size":list(out.size),"counts":counts,"geometryMaskUnchanged":True,"outputsSha256":hashes,"pillowVersion":pillow_version,"numpyVersion":np.__version__,"artisticStatus":"PENDING_HUMAN","compatibilityStatus":"PENDING"},indent=2)+"\n",encoding="utf-8")


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",default=".")
    p.add_argument("--commit",required=True)
    p.add_argument("--output",required=True)
    a=p.parse_args()
    produce(a.root,a.commit,a.output)
