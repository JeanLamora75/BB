"""Real full-portrait evidence; no claim of exhaustive compatibility."""
import hashlib
import io
import json
from pathlib import Path
from PIL import Image, ImageChops
from . import lab_skin
from .portrait_lab import ROOT, BASE, ASSETS, catalog, render, hair_palettes
from .lab_context import inventory, scar_options

APPROVAL = ROOT / "docs/portraits/skin/HUM-20261204/inventory.json"

def png_digest(image):
    buffer=io.BytesIO()
    image.save(buffer,format="PNG")
    return hashlib.sha256(buffer.getvalue()).hexdigest()

def verify_approval():
    data=json.loads(APPROVAL.read_text(encoding="utf-8"))
    with Image.open(BASE) as source:
        base=source.resize((512,512),Image.Resampling.LANCZOS)
    assert png_digest(lab_skin.candidate_mask(base)) == data["maskSha256"]
    assert hashlib.sha256(BASE.read_bytes()).hexdigest() == data["baseSha256"]
    assert set(lab_skin.palettes(ROOT)) == {p["id"] for p in data["items"]}
    for p in data["items"]:
        assert png_digest(lab_skin.tint(ROOT,BASE,base,p["id"])) == p["sha256"], p["id"]

def run(output):
    verify_approval()
    entries=catalog()
    from .lab_catalog import approvals, preferred
    pool=preferred(entries,approvals(ROOT,entries),True)
    options={k:[v for v in x if v] for k,x in pool.items()}
    models=list(inventory(ROOT)["pilosity"])
    scars=list(scar_options(ROOT))
    colors=list(hair_palettes())
    skins=list(lab_skin.palettes(ROOT))
    output.mkdir(parents=True,exist_ok=False)
    rows=[]
    # 15 controlled witnesses with identical face, plus 60 rotating full assemblies.
    fixed=dict(eyes="E02",eyebrows="S02",noses="N02",mouths="B07-v3",tattoo="T04-v2",hair="C04")
    cases=[(dict(fixed,skin_color=skin),"controlled") for skin in skins]
    for i in range(60):
        choice={k:v[i%len(v)] for k,v in options.items()}
        choice.update(skin_color=skins[i%15],pilosity=models[i%len(models)],scar=scars[i%len(scars)],
                      hair_color=colors[i%12],brow_color=colors[i%12],beard_color=colors[i%12])
        cases.append((choice,"rotating"))
    for i,(choice,kind) in enumerate(cases):
        image=render(choice,entries)
        witness=render(dict(choice,skin_color=""),entries)
        assert image.mode=="RGBA" and image.size==(512,512)
        assert image.getchannel("A").tobytes()==witness.getchannel("A").tobytes()
        assert image.tobytes()!=witness.tobytes()
        name=f"{i+1:03}-{choice['skin_color']}.png"
        image.save(output/name)
        rows.append({"kind":kind,"selection":choice,"file":name,"sha256":hashlib.sha256((output/name).read_bytes()).hexdigest()})
    (output/"audit.json").write_text(json.dumps({"status":"technical_pass_visual_review_pending","cases":rows},indent=2),encoding="utf-8")
    print(f"PASS {len(rows)} full portrait cases; approved anatomical render digests reproduced")
if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",type=Path,required=True)
    run(parser.parse_args().output)
