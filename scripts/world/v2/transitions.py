"""WM-UX02.3: compose approved terrain sources using V2 resolution and Pillow."""
import argparse
import hashlib
import json
from pathlib import Path
import math
import numpy as np
from PIL import Image, __version__ as pillow_version
from scripts.world.v2.ter01 import exact_commit, resolve_terrain
from scripts.portraits.v2.resolver import _json_blob

MANIFEST = "scripts/world/v2/manifests/wm-ux02-transitions.json"
W, H, OVERLAP = 1536, 1024, 512
PAIRS = (("TR01","R2","TER02-A",1101), ("TR02","R2","TER03-A",1102), ("TR03","TER03-A","TER04-A",1103))


def noise(rng, nx, ny):
    data = rng.uniform(-1, 1, (ny, nx)).astype(np.float32)
    return np.asarray(Image.fromarray(data).resize((OVERLAP,H), Image.Resampling.BICUBIC))


def mask(seed):
    rng = np.random.default_rng(seed)
    y = np.arange(H)[:,None]
    x = np.arange(OVERLAP)[None,:]
    # Meandering biome front with irregular tongues and small patches.
    center = OVERLAP/2 + 56*np.sin(y*2*math.pi/H+0.4) + 35*np.sin(y*4*math.pi/H+1.1)
    displacement = 78*noise(rng,6,9)+42*noise(rng,15,24)+17*noise(rng,44,74)+5*noise(rng,130,260)
    t = np.clip((x-center+displacement)/122+.5,0,1)
    t = t*t*(3-2*t)
    a = np.rint(t*255).astype(np.uint8)
    a[:,0] = 0
    a[:,-1] = 255
    return Image.fromarray(a)


def transition(left, right, seed):
    for image in (left,right):
        if image.mode != "RGBA" or image.size != (1024,1024) or image.getchannel("A").getextrema() != (255,255):
            raise ValueError("Invalid source")
    a = mask(seed)
    out = Image.new("RGBA",(W,H))
    out.paste(left,(0,0))
    out.paste(right,(OVERLAP,0))
    # Neither texture repeats: use native pixels on the common overlap.
    blended = Image.composite(right.crop((0,0,OVERLAP,H)),left.crop((OVERLAP,0,1024,H)),a)
    out.paste(blended,(OVERLAP,0))
    assert out.crop((0,0,OVERLAP,H)).tobytes() == left.crop((0,0,OVERLAP,H)).tobytes()
    assert out.crop((1024,0,W,H)).tobytes() == right.crop((OVERLAP,0,1024,H)).tobytes()
    assert out.getchannel("A").getextrema() == (255,255)
    return out, a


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
