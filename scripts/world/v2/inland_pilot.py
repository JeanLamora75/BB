"""WM-UX03.3: illustrative inland-water styles, not a hydrographic dataset."""
import argparse
import hashlib
import json
from pathlib import Path
import tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, __version__ as pillow_version
from scripts.world.v2.ter01 import exact_commit
from scripts.portraits.v2.resolver import _json_blob
from scripts.world.v2.coast_pilot_r3 import produce as coast_produce, distance, noise, smooth, layer

MANIFEST="scripts/world/v2/manifests/wm-ux03-inland-r1.json"

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def zone(size, polygons, radius):
    im=Image.new("L",size)
    draw=ImageDraw.Draw(im)
    for polygon in polygons:
        draw.polygon([tuple(p) for p in polygon],fill=255)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(radius)),dtype=np.float32)/255

def compose(base,land,m):
    w,h=base.size
    lm=np.asarray(land)>0
    water=~lm
    # Deliberately drawn study windows, not assertions about actual water types.
    basin=zone(base.size,[m["basinZone"]],m["featherPx"])*water
    channel=zone(base.size,m["channelZones"],m["featherPx"])*water*(1-basin)
    d=distance(lm,64)
    rng=np.random.default_rng(m["seed"])
    broad=noise(rng,(11,13),(w,h))
    detail=noise(rng,(55,63),(w,h))
    grain=noise(rng,(260,290),(w,h))
    x=np.arange(w,dtype=np.float32)[None,:]
    y=np.arange(h,dtype=np.float32)[:,None]
    # Narrow channels: darker central thread, olive-blue shallows and longitudinal reflections.
    f=smooth(d/28)
    edge=np.array([86,131,117],np.float32)
    core=np.array([32,84,86],np.float32)
    stream=edge+(core-edge)*f[...,None]
    # Direction follows the local bank-distance gradient; no simulated flow direction.
    gy,gx=np.gradient(np.asarray(Image.fromarray(np.uint8(d/64*255)).filter(ImageFilter.GaussianBlur(2.5)),dtype=np.float32))
    stream+=(5*broad+3*detail+1.5*grain)[...,None]
    # Basin: quiet blue-green water, softly broken glints and a deeper centre.
    f2=smooth(d/46)
    lake=np.array([91,143,135],np.float32)+(np.array([37,79,98],np.float32)-np.array([91,143,135],np.float32))*f2[...,None]
    lake+=(7*broad+3*detail+1.4*grain+1.6*np.sin((y+11*broad)/5)*smooth((detail+.25)/.8))[...,None]
    def strokes(rgb,mask,channel_style):
        im=Image.fromarray(np.uint8(np.rint(rgb).clip(0,255)),"RGB").convert("RGBA")
        marks=Image.new("RGBA",(w,h))
        dr=ImageDraw.Draw(marks)
        candidates=np.argwhere((mask>.7)&(d>5))
        if len(candidates):
            for i in rng.choice(len(candidates),size=min(len(candidates),1800 if channel_style else 1400),replace=False):
                py,px=map(int,candidates[i])
                if rng.random()>.48+.25*float(detail[py,px]):
                    continue
                if channel_style:
                    vx,vy=-float(gy[py,px]),float(gx[py,px])
                    mag=(vx*vx+vy*vy)**.5
                    if mag<.08:
                        vx,vy=0.,1.
                    else:
                        vx,vy=vx/mag,vy/mag
                else:
                    vx,vy=1.,float(rng.uniform(-.12,.12))
                length=float(rng.uniform(5,19) if channel_style else rng.uniform(8,26))
                # Short lines, never an ocean-wave icon or a continuous border.
                dr.line([(px-vx*length/2,py-vy*length/2),(px+vx*length/2,py+vy*length/2)],fill=(187,211,185,int(rng.integers(16,54))),width=1)
        return np.asarray(Image.alpha_composite(im,marks.filter(ImageFilter.GaussianBlur(.35))).convert("RGB"),dtype=np.float32)
    layers={"channel":layer(strokes(stream,channel,True),channel),"basin":layer(strokes(lake,basin,False),basin)}
    out=base.copy()
    for im in layers.values():
        out=Image.alpha_composite(out,im)
    changed=np.any(np.asarray(out)!=np.asarray(base),axis=2)
    eligible=np.zeros(lm.shape,dtype=bool)
    for im in layers.values():
        eligible|=np.asarray(im)[:,:,3]>0
    assert not np.any(eligible&lm)
    assert not np.any(changed&~eligible)
    assert np.array_equal(np.asarray(out)[lm],np.asarray(base)[lm])
    assert out.getchannel("A").getextrema()==(255,255)
    return out,layers,{"landChanged":int(np.count_nonzero(changed&lm)),"waterChanged":int(np.count_nonzero(changed&water)),"outsideLayerChanged":int(np.count_nonzero(changed&~eligible)),"channelLayerPixels":int(np.count_nonzero(np.asarray(layers["channel"])[:,:,3])),"basinLayerPixels":int(np.count_nonzero(np.asarray(layers["basin"])[:,:,3]))}

def produce(root,commit,output):
    exact_commit(root,commit)
    m=_json_blob(root,commit,MANIFEST)
    exact_commit(root,m["sourceCommit"])
    exact_commit(root,m["coastExecutionCommit"])
    output=Path(output)
    if output.exists():
        raise FileExistsError(output)
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)/"coast"
        coast_produce(root,m["coastExecutionCommit"],folder)
        for name,key in (("coast-r3.png","coastSha256"),("land-mask.png","maskSha256")):
            if digest(folder/name)!=m[key]:
                raise ValueError("Approved input mismatch: "+name)
        with Image.open(folder/"coast-r3.png") as im:
            base=im.convert("RGBA")
        with Image.open(folder/"land-mask.png") as im:
            land=im.convert("L")
        evidence=json.loads((folder/"composition-evidence.json").read_text())
    assert evidence["manifestPath"]==m["coastManifest"] and evidence["sourceCommit"]==m["sourceCommit"]
    assert base.size==land.size==(1860,1800)
    out,layers,counts=compose(base,land,m)
    assert counts["channelLayerPixels"]>0 and counts["basinLayerPixels"]>0
    output.mkdir()
    out.save(output/"inland-r1.png")
    base.save(output/"coast-r3-reference.png")
    land.save(output/"land-mask.png")
    for k,im in layers.items():
        im.save(output/("layer-"+k+".png"))
    out.crop((1270,0,1660,870)).save(output/"channel-detail.png")
    out.crop((1070,1010,1840,1530)).save(output/"basin-detail.png")
    hashes={p.name:digest(p) for p in output.glob("*.png")}
    (output/"composition-evidence.json").write_text(json.dumps({"pipeline":m["pipeline"],"executionCommit":commit,"sourceCommit":m["sourceCommit"],"coastExecutionCommit":m["coastExecutionCommit"],"manifestPath":MANIFEST,"upstreamManifest":m["coastManifest"],"size":list(out.size),"counts":counts,"geometryMaskUnchanged":True,"outputsSha256":hashes,"pillowVersion":pillow_version,"numpyVersion":np.__version__,"artisticStatus":"PENDING_HUMAN","compatibilityStatus":"PENDING","notes":"Manually drawn study windows clipped to existing water; no named or classified hydrographic features."},indent=2)+"\n",encoding="utf-8")

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",default=".")
    p.add_argument("--commit",required=True)
    p.add_argument("--output",required=True)
    a=p.parse_args()
    produce(a.root,a.commit,a.output)
