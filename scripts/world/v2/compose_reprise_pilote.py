"""Recompose le secteur pilote BB-GFX V2 du 13 décembre 2026 avec Pillow.
Emprise monde (xmin, ymin, xmax, ymax) : (80, 145, 390, 445).
6 pixels/unité ; transformation monde -> raster : [6, 0, 0, 6, -480, -870].
Fond eaux intérieures R1 ; pas une carte R01 complète.
"""
from pathlib import Path
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "assets/world/pilots/bb-gfx-v2"
SIZE = (1860, 1800)
LAYERS = (
    "rel02-collines.png", "rel01-montagnes.png", "veg01-ombres.png",
    "veg01-sous-bois.png", "veg01-coniferes.png", "veg02-a-ombres.png",
    "veg02-a-feuillus.png",
)

def compose():
    with Image.open(ASSETS / "fond.png") as im:
        result = im.convert("RGBA")
    with Image.open(ASSETS / "masque-terrestre.png") as im:
        land = im.convert("L").point(lambda x: 255 if x else 0)
    if result.size != SIZE or land.size != SIZE:
        raise ValueError("Dimensions du pilote incompatibles")
    water = ImageChops.invert(land)
    for name in LAYERS:
        with Image.open(ASSETS / name) as im:
            layer = im.convert("RGBA")
        if layer.size != SIZE:
            raise ValueError(f"Dimensions incompatibles : {name}")
        if ImageChops.multiply(layer.getchannel("A"), water).getbbox():
            raise ValueError(f"Calque hors terre : {name}")
        result = Image.alpha_composite(result, layer)
    output = ASSETS / "paysage.png"
    if output.exists():
        with Image.open(output) as existing:
            old = existing.convert("RGBA")
            if old.size != SIZE or old.tobytes() != result.tobytes():
                raise FileExistsError(f"Refus de remplacer un rendu différent : {output}")
    else:
        result.save(output)
    print(output)

if __name__ == "__main__":
    compose()
