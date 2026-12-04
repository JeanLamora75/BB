"""Exploratory skin candidate from the immutable naked anatomical PNG.
Chromatic selection is conservative and requires visual review; not a nominal semantic mask.
"""
import hashlib
import json
from PIL import Image, ImageChops
from .palette import recolor

BASE_SHA256 = "17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844"

def palettes(root):
    data = json.loads((root / "assets/portraits/species/human/palettes.json").read_text(encoding="utf-8"))
    return {p["id"]: (p["labelFr"], tuple(bytes.fromhex(p["colors"]["skin-base"][1:]))) for p in data["skinPalettes"]}

def candidate_mask(base):
    if base.mode != "RGBA" or base.size != (512,512):
        raise ValueError("Gabarit RGBA 512 requis")
    # Only warm chromatic anatomical pixels; retain neutral ink and near-neutral highlights.
    values = bytes(a if a and r >= 45 and r-g >= 8 and g-b >= 3 and r-b >= 18 else 0
                   for r,g,b,a in base.getdata())
    mask = Image.frombytes("L", base.size, values)
    if not mask.getbbox():
        raise ValueError("Masque candidat vide")
    return mask

def tint(root, source_path, base, key):
    if not key:
        return base
    if hashlib.sha256(source_path.read_bytes()).hexdigest() != BASE_SHA256:
        raise ValueError("Gabarit peau non reconnu")
    rgb = palettes(root)[key][1]
    return recolor(base, {"skin": candidate_mask(base)}, {"skin": rgb}, ("skin",))

def evidence(root, output):
    path = root / "assets/portraits/species/human/male/base/human-male-base-original.png"
    with Image.open(path) as source:
        base = source.resize((512,512), Image.Resampling.LANCZOS)
    output.mkdir(parents=True, exist_ok=False)
    mask = candidate_mask(base)
    mask.save(output/"skin-mask-candidate.png")
    base.save(output/"original.png")
    for key in palettes(root):
        tint(root,path,base,key).save(output/(key+".png"))
    report = {"status":"candidate_visual_review_pending","base_sha256":BASE_SHA256,
              "mask_pixels":sum(mask.histogram()[1:]),"palette_ids":list(palettes(root)),
              "sha256":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(output.glob("*.png"))}}
    (output/"audit.json").write_text(json.dumps(report,indent=2),encoding="utf-8")

if __name__ == "__main__":
    import argparse
    from pathlib import Path
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,required=True)
    evidence(Path(__file__).resolve().parents[3],p.parse_args().output)

def feature_mask(layer, slot):
    """Exploratory chromatic mask of skin-bearing feature PNGs, not an artistic approval.
    Preserve neutral ink, whites and dark pixels. Mouth reds and non-warm iris hues
    are excluded conservatively; warm iris / lip boundaries still need visual review.
    """
    if slot not in ("eyes","noses","mouths") or layer.mode!="RGBA" or layer.size!=(512,512):
        raise ValueError("Invalid skin-bearing feature")
    data=bytes(a if a and r>=45 and r-g>=8 and g-b>=3 and r-b>=18
               and (slot!="mouths" or (g>=0.58*r and b>=0.30*r))
               else 0 for r,g,b,a in layer.getdata())
    return Image.frombytes("L",layer.size,data)

def tint_feature(root, layer, slot, key):
    if not key:
        return layer
    mask=feature_mask(layer,slot)
    if not mask.getbbox():
        return layer
    return recolor(layer,{"skin":mask},{"skin":palettes(root)[key][1]},("skin",))
