"""WM-UX02.3: compose approved terrain sources using V2 resolution and Pillow."""
import argparse
import hashlib
import json
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageFilter, __version__ as pillow_version
from scripts.world.v2.ter01 import exact_commit, resolve_terrain
from scripts.portraits.v2.resolver import _json_blob

MANIFEST = "scripts/world/v2/manifests/wm-ux02-transitions-r2.json"
W, H, OVERLAP = 1344, 1024, 704
PAIRS = (("TR01-R2","R2","TER02-A",4201), ("TR02-R2","R2","TER03-A",4202), ("TR03-R2","TER03-A","TER04-A",4203))


def noise(rng, ny, nx):
    data = rng.uniform(-1,1,(ny,nx)).astype(np.float32)
    return np.array(Image.fromarray(data).resize((OVERLAP,H),Image.Resampling.BICUBIC),dtype=np.float32)


def mask(seed):
    rng = np.random.default_rng(seed)
    x = np.linspace(0,1,OVERLAP,dtype=np.float32)[None,:]
    y = np.linspace(0,1,H,dtype=np.float32)[:,None]
    bias = 2.15*(x-0.5) - 0.20*np.sin(2*math.pi*y+rng.uniform(0,2*math.pi)) - 0.10*np.sin(4*math.pi*y+rng.uniform(0,2*math.pi))
    field = bias + 0.90*noise(rng,9,13) + 0.35*noise(rng,18,28)
    if seed == 4201:
        field = field + 0.10*(x-0.45) + 0.20*(noise(rng,14,20)>0.45) - 0.14*(noise(rng,22,34)<-0.55)
    elif seed == 4202:
        field = field + 0.16*(x-0.5) + 0.24*(noise(rng,16,24)>0.40) - 0.18*(noise(rng,30,44)<-0.52)
    elif seed == 4203:
        field = field + 0.06*(x-0.5) + 0.15*(noise(rng,18,26)>0.50) - 0.12*(noise(rng,28,40)<-0.58)
    else:
        raise ValueError("Unknown seed")
    binary = (field>0).astype(np.uint8)*255
    binary[:,:8]=0
    binary[:,-8:]=255
    alpha = np.array(Image.fromarray(binary).filter(ImageFilter.GaussianBlur(radius=3.2)),dtype=np.uint8)
    alpha[:,0]=0
    alpha[:,-1]=255
    return Image.fromarray(alpha)


def transition(left,right,seed):
    for image in (left,right):
        if image.mode != "RGBA" or image.size != (1024,1024) or image.getchannel("A").getextrema() != (255,255):
            raise ValueError("Invalid source")
    start = 1024-OVERLAP
    a = mask(seed)
    out = Image.new("RGBA",(W,H))
    out.paste(left.crop((0,0,start,H)),(0,0))
    out.paste(Image.composite(right.crop((0,0,OVERLAP,H)),left.crop((start,0,1024,H)),a),(start,0))
    out.paste(right.crop((OVERLAP,0,1024,H)),(1024,0))
    assert out.crop((0,0,start,H)).tobytes() == left.crop((0,0,start,H)).tobytes()
    assert out.crop((1024,0,W,H)).tobytes() == right.crop((OVERLAP,0,1024,H)).tobytes()
    assert out.getchannel("A").getextrema() == (255,255)
    return out,a


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def produce(root, commit, output):
    exact_commit(root,commit)
    contract = _json_blob(root,commit,MANIFEST)
    expected = [{"id":n,"left":l,"right":r,"seed":s} for n,l,r,s in PAIRS]
    if contract != {"schemaVersion":1,"pipeline":"BB-GFX-V2-cartography-exploratory",
                    "sourceCommit":contract.get("sourceCommit"),"width":W,"height":H,
                    "overlap":OVERLAP,"experiments":expected}:
        raise ValueError("Unexpected transition contract")
    source = contract["sourceCommit"]
    exact_commit(root,source)
    inputs = {}
    for revision in ("R2","TER02-A","TER03-A","TER04-A"):
        manifest, catalogue, data, image = resolve_terrain(root,source,revision)
        inputs[revision] = (image,{"manifest":manifest,"catalogue":catalogue,"sha256":hashlib.sha256(data).hexdigest()})
    output = Path(output)
    output.mkdir(exist_ok=False)
    results = []
    for name,l,r,seed in PAIRS:
        image, alpha = transition(inputs[l][0],inputs[r][0],seed)
        target = output / (name+".png")
        image.save(target)
        alpha.save(output/(name+"-mask.png"))
        with Image.open(target) as saved:
            saved.load()
            assert saved.size == (W,H) and saved.mode == "RGBA" and saved.tobytes() == image.tobytes()
        results.append({"id":name,"left":l,"right":r,"seed":seed,"sha256":digest(target),
                        "maskSha256":digest(output/(name+"-mask.png")),"size":[W,H],
                        "opaque":True,"outerStripsPixelIdentical":True})
    (output/"composition-evidence.json").write_text(json.dumps({
        "pipeline":"BB-GFX-V2-cartography-exploratory","executionCommit":commit,"sourceCommit":source,
        "manifestPath":MANIFEST,"inputs":{k:v[1] for k,v in inputs.items()},
        "pillowVersion":pillow_version,"numpyVersion":np.__version__,"results":results,
        "technicalStatus":"CANDIDATE_COMPOSED","artisticStatus":"PENDING_HUMAN",
        "compatibilityStatus":"PENDING","publicationStatus":"CI_ARTIFACT_ONLY"
    },indent=2)+"\n",encoding="utf-8")


if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root",default=".")
    p.add_argument("--commit",required=True)
    p.add_argument("--output",required=True)
    args=p.parse_args()
    produce(args.root,args.commit,args.output)
