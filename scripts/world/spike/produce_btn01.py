"""BTN01: bouton d'action principal, candidat exploratoire World Map BB."""
import argparse
import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageFilter

SOURCES = {
    'MAT06-tissu-eprouve.png': '9dc25abfb6bb2c0d7ac7f6ec205abae0f4972151d7292ff832cb2bcc109dc2f0',
    'parchemin-eprouve.png': '04ac08caf0e2c8dc90ff68f409394670b112278d5291dc0b118b50426651484a',
}
W, H = 320, 92

def load(root: Path, name: str) -> Image.Image:
    p = root / 'assets/world/textures' / name
    if hashlib.sha256(p.read_bytes()).hexdigest() != SOURCES[name]:
        raise ValueError(f'Source hash mismatch: {p}')
    return Image.open(p).convert('RGB')

def corners(x0, y0, x1, y1, c):
    return [(x0+c,y0),(x1-c,y0),(x1,y0+c),(x1,y1-c),(x1-c,y1),(x0+c,y1),(x0,y1-c),(x0,y0+c)]

def mask(poly):
    m = Image.new('L',(W,H),0)
    ImageDraw.Draw(m).polygon(poly,fill=255)
    return m

def build(root: Path) -> Image.Image:
    cloth = ImageOps.fit(load(root,'MAT06-tissu-eprouve.png'),(W,H))
    cloth = ImageOps.colorize(ImageOps.grayscale(cloth),'#120e0b','#6b533c').convert('RGBA')
    cloth = Image.blend(cloth, Image.new('RGBA',(W,H),(95,70,45,255)), 0.15)

    paper = ImageOps.fit(load(root,'parchemin-eprouve.png'),(W,H)).filter(ImageFilter.GaussianBlur(0.9))
    paper = Image.blend(paper,Image.new('RGB',(W,H),'#ddbd87'),0.62).convert('RGBA')
    paper = Image.blend(paper, Image.new('RGBA',(W,H),(225,204,165,255)),0.25)

    outer = corners(5,6,314,85,16)
    mid = corners(8,9,311,82,14)
    inner = corners(18,18,301,73,11)

    im = Image.new('RGBA',(W,H),(0,0,0,0))
    shadow = mask([(x,y+4) for x,y in outer]).filter(ImageFilter.GaussianBlur(3))
    shade = Image.new('RGBA',(W,H),(0,0,0,0))
    shade.putalpha(shadow.point(lambda x:int(x*0.6)))
    im.alpha_composite(shade)

    im.paste(cloth,(0,0),mask(outer))
    d = ImageDraw.Draw(im)
    d.line(outer+[outer[0]],fill='#0f0b09',width=2)
    d.line(mid+[mid[0]],fill='#a58b6b',width=1)

    highlight = Image.new('RGBA',(W,H),(0,0,0,0))
    hd = ImageDraw.Draw(highlight)
    hd.rounded_rectangle((11,11,308,46), radius=12, fill=(255,240,220,28))
    hd.rounded_rectangle((15,15,304,34), radius=9, fill=(255,250,245,18))
    im.alpha_composite(highlight)

    lip = corners(15,15,304,76,12)
    d.polygon(lip, fill='#1b140f')
    im.paste(paper,(0,0),mask(inner))
    d = ImageDraw.Draw(im)
    d.line(inner+[inner[0]], fill='#8e6c46', width=1)

    for y,col in [(17,'#ceb086'),(74,'#5b4632')]:
        d.line((24,y,295,y), fill=col, width=1)
    for x in [25,295]:
        for y in [20,72]:
            d.ellipse((x-1,y-1,x+1,y+1), fill='#cfb791', outline='#604a36')
    return im

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--root', type=Path, required=True)
    p.add_argument('--output', type=Path, required=True)
    a = p.parse_args()
    if a.output.exists():
        raise FileExistsError(a.output)
    a.output.parent.mkdir(parents=True, exist_ok=True)
    build(a.root).save(a.output)
