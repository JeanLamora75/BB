"""BTN02 V1: secondary action artwork, exploratory World Map BB."""
import argparse
import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageFilter

BASE_SHA = '2bfd2ce0a99bee3a95c0b9b8c18ad4ee1c8557c1a79ed029619cc40508279b67'
CLOTH_SHA = '9dc25abfb6bb2c0d7ac7f6ec205abae0f4972151d7292ff832cb2bcc109dc2f0'

def load(path, sha, mode):
    if hashlib.sha256(path.read_bytes()).hexdigest() != sha:
        raise ValueError(f'Source hash mismatch: {path}')
    return Image.open(path).convert(mode)

def build(base_path, cloth_path):
    im = load(base_path, BASE_SHA, 'RGBA')
    cloth = load(cloth_path, CLOTH_SHA, 'RGB')
    cloth = ImageOps.fit(cloth, im.size).filter(ImageFilter.GaussianBlur(.35))
    cloth = ImageOps.colorize(ImageOps.grayscale(cloth), '#241c17', '#79644f').convert('RGBA')
    cloth = Image.blend(cloth, Image.new('RGBA', im.size, '#3e3025'), .25)
    poly = [(29,18),(290,18),(301,29),(301,62),(290,73),(29,73),(18,62),(18,29)]
    mask = Image.new('L',im.size)
    ImageDraw.Draw(mask).polygon(poly,fill=255)
    im.paste(cloth,(0,0),mask)
    d=ImageDraw.Draw(im)
    d.line(poly+[poly[0]],fill='#74604b',width=1)
    d.line((29,19,290,19),fill='#9a8061',width=1)
    d.line((29,72,290,72),fill='#241a14',width=1)
    return im

if __name__ == '__main__':
    p=argparse.ArgumentParser(); p.add_argument('--base',type=Path,required=True); p.add_argument('--cloth',type=Path,required=True); p.add_argument('--output',type=Path,required=True); a=p.parse_args()
    if a.output.exists(): raise FileExistsError(a.output)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    build(a.base,a.cloth).save(a.output)
