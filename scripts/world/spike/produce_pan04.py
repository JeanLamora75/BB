"""PAN04: plaquette compacte, candidat exploratoire World Map BB."""
import argparse
import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageFilter

SOURCES = {
    'MAT06-tissu-eprouve.png': '9dc25abfb6bb2c0d7ac7f6ec205abae0f4972151d7292ff832cb2bcc109dc2f0',
    'parchemin-eprouve.png': '04ac08caf0e2c8dc90ff68f409394670b112278d5291dc0b118b50426651484a',
}
W, H = 360, 84

def load(root, name):
    p = root / 'assets/world/textures' / name
    if hashlib.sha256(p.read_bytes()).hexdigest() != SOURCES[name]:
        raise ValueError(f'Source hash mismatch: {p}')
    return Image.open(p).convert('RGB')

def corners(x0, y0, x1, y1, c):
    return [(x0+c,y0),(x1-c,y0),(x1,y0+c),(x1,y1-c),(x1-c,y1),(x0+c,y1),(x0,y1-c),(x0,y0+c)]

def mask(poly):
    m = Image.new('L',(W,H)); ImageDraw.Draw(m).polygon(poly,fill=255); return m

def build(root):
    cloth = ImageOps.fit(load(root,'MAT06-tissu-eprouve.png'),(W,H))
    cloth = ImageOps.colorize(ImageOps.grayscale(cloth),'#17120f','#77604a').convert('RGBA')
    paper = ImageOps.fit(load(root,'parchemin-eprouve.png'),(W,H)).filter(ImageFilter.GaussianBlur(1.1))
    paper = Image.blend(paper,Image.new('RGB',(W,H),'#e1c99b'),.70).convert('RGBA')
    outer = corners(5,5,354,75,10)
    inner = corners(16,15,343,65,6)
    im = Image.new('RGBA',(W,H))
    shadow = mask([(x,y+3) for x,y in outer]).filter(ImageFilter.GaussianBlur(2))
    shade = Image.new('RGBA',(W,H)); shade.putalpha(shadow.point(lambda x:int(x*.65))); im.alpha_composite(shade)
    im.paste(cloth,(0,0),mask(outer))
    d = ImageDraw.Draw(im)
    d.line(outer+[outer[0]],fill='#100d0b',width=2)
    bevel = corners(8,8,351,72,8); d.line(bevel+[bevel[0]],fill='#8b765b',width=1)
    lip = corners(13,12,346,68,7); d.polygon(lip,fill='#1d1510')
    im.paste(paper,(0,0),mask(inner))
    d = ImageDraw.Draw(im); d.line(inner+[inner[0]],fill='#8b6a43',width=1)
    return im

if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('--root',type=Path,required=True); p.add_argument('--output',type=Path,required=True); a=p.parse_args()
    if a.output.exists(): raise FileExistsError(a.output)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    build(a.root).save(a.output)
