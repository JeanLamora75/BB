"""Exports techniques des masters LST01 et SEP01 approuvés, hors certification BB-GFX V2."""
from pathlib import Path
from PIL import Image
import argparse

ITEMS = [("LST01-ligne-registre", 1200), ("SEP01-separateur-ornemental", 1200)]

def export(source, output, width):
    with Image.open(source) as image:
        image = image.convert("RGBA")
        alpha = image.getchannel("A").point(lambda x: 0 if x <= 16 else x)
        image.putalpha(alpha)
        l, t, r, b = alpha.getbbox()
        bounds = (max(0,l-4), max(0,t-4), min(image.width,r+4), min(image.height,b+4))
        image = image.crop(bounds)
        image = image.resize((width, round(image.height*width/image.width)), Image.Resampling.LANCZOS)
        image.save(output, optimize=True)
        return bounds

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--source-dir", type=Path, required=True)
    p.add_argument("--output-dir", type=Path, required=True)
    a = p.parse_args()
    a.output_dir.mkdir(parents=True, exist_ok=True)
    for stem, width in ITEMS:
        output = a.output_dir / (stem + ".png")
        if output.exists(): raise FileExistsError(output)
        export(a.source_dir / (stem + "-source.png"), output, width)
