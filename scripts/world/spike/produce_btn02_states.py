"""BTN02 V1 states; exploratory World Map artwork, not runtime code."""
import argparse
import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance

BASE_SHA = "5d81a65883d48637dcb8fb6688a70feb24ff871b366444c1181b27548f0a6a0c"
STEM = "BTN02-bouton-action-secondaire"

def tone(base, brightness, saturation=1.0, tint=None, weight=0):
    rgb = ImageEnhance.Brightness(base.convert("RGB")).enhance(brightness)
    rgb = ImageEnhance.Color(rgb).enhance(saturation)
    if tint is not None:
        rgb = Image.blend(rgb, Image.new("RGB", rgb.size, tint), weight)
    rgb.putalpha(base.getchannel("A"))
    return rgb

def outline(im, bounds, cut, color, width):
    x0, y0, x1, y1 = bounds
    p = [(x0+cut,y0),(x1-cut,y0),(x1,y0+cut),(x1,y1-cut),(x1-cut,y1),(x0+cut,y1),(x0,y1-cut),(x0,y0+cut)]
    ImageDraw.Draw(im).line(p + [p[0]], fill=color, width=width)

def build(base):
    hover = tone(base, 1.10, 1.04)
    outline(hover, (18,18,301,73), 11, "#b99873", 2)

    pressed = tone(base, 0.80, 0.95)
    d = ImageDraw.Draw(pressed)
    d.line((29,19,290,19), fill="#241a14", width=2)
    d.line((29,72,290,72), fill="#9a8061", width=2)

    selected = tone(base, 1.00, 1.08, "#9f6e35", 0.10)
    outline(selected, (18,18,301,73), 11, "#cf963d", 3)
    d = ImageDraw.Draw(selected)
    d.line((20,31,20,60), fill="#92541c", width=3)
    d.line((299,31,299,60), fill="#92541c", width=3)

    disabled = tone(base, 0.86, 0.14, "#8f887d", 0.18)
    outline(disabled, (18,18,301,73), 11, "#7b7367", 1)

    focus = Image.new("RGBA", base.size)
    outline(focus, (2,3,317,89), 18, "#21160c", 4)
    outline(focus, (2,3,317,89), 18, "#fff0c2", 2)
    return {
        "survole": hover,
        "presse": pressed,
        "selectionne": selected,
        "desactive": disabled,
        "focus-overlay": focus,
    }

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--base", type=Path, required=True)
    p.add_argument("--output-dir", type=Path, required=True)
    a = p.parse_args()
    if hashlib.sha256(a.base.read_bytes()).hexdigest() != BASE_SHA:
        raise ValueError("BTN02 original hash mismatch")
    outputs = build(Image.open(a.base).convert("RGBA"))
    paths = {k: a.output_dir / f"{STEM}-{k}.png" for k in outputs}
    if any(p.exists() for p in paths.values()):
        raise FileExistsError("Refusing to overwrite state asset")
    a.output_dir.mkdir(parents=True, exist_ok=True)
    for k, img in outputs.items():
        img.save(paths[k])
