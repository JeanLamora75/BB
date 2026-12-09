"""WM-DA05 — export of the approved FRM01 source; no new art."""
from pathlib import Path
from PIL import Image
import hashlib, argparse
SOURCE_SHA = "b4b7e801ad213fae83fc6639f022e2f1e0e99de56163010e8faaf5d94bbf9879"
SLICE = 216

def export(source, output):
    if hashlib.sha256(source.read_bytes()).hexdigest() != SOURCE_SHA:
        raise ValueError("Unapproved FRM01 source")
    im = Image.open(source).convert("RGBA")
    cropped = im.crop(im.getchannel("A").getbbox())
    w = 1200
    h = round(cropped.height * w / cropped.width)
    im = cropped.resize((w,h), Image.Resampling.LANCZOS)
    # The central opening is intentionally unused; remove only imperceptible alpha residue there.
    rect = (SLICE, SLICE, w-SLICE, h-SLICE)
    if im.getchannel("A").crop(rect).getextrema()[1] > 3:
        raise ValueError("Opening not clear")
    im.paste((0,0,0,0), rect)
    if output.exists():
        raise FileExistsError(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    im.save(output, optimize=True)

if __name__ == "__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--source", type=Path, required=True)
    p.add_argument("--output", type=Path, required=True)
    a=p.parse_args()
    export(a.source,a.output)
