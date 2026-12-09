"""PAN02: compact contextual panel, candidate World Map asset."""
from pathlib import Path
import argparse
import hashlib
from PIL import Image, ImageDraw, ImageOps, ImageFilter

SOURCES = {
    'MAT06-tissu-eprouve.png': '9dc25abfb6bb2c0d7ac7f6ec205abae0f4972151d7292ff832cb2bcc109dc2f0',
    'parchemin-eprouve.png': '04ac08caf0e2c8dc90ff68f409394670b112278d5291dc0b118b50426651484a',
}
W, H = 600, 300

def load(root, name):
    p = root / 'assets/world/textures' / name
    if hashlib.sha256(p.read_bytes()).hexdigest() != SOURCES[name]:
        raise ValueError(f'Source hash mismatch: {p}')
    return Image.open(p).convert('RGB')

def cut_rect(x0, y0, x1, y1, c):
    return [(x0+c,y0),(x1-c,y0),(x1,y0+c),(x1,y1-c),(x1-c,y1),(x0+c,y1),(x0,y1-c),(x0,y0+c)]

def mask(poly):
    m = Image.new('L',(W,H)); ImageDraw.Draw(m).polygon(poly,fill=255); return m

def build(root):
    cloth = load(root, 'MAT06-tissu-eprouve.png')
    paper = load(root, 'parchemin-eprouve.png')
    cloth = ImageOps.colorize(ImageOps.grayscale(ImageOps.fit(cloth,(W,H))), '#17120f', '#77604a').convert('RGBA')
    paper = ImageOps.fit(paper,(W,H)).filter(ImageFilter.GaussianBlur(1.0))
    paper = Image.blend(paper, Image.new('RGB',(W,H),'#e1c99b'), .58).convert('RGBA')
    outer = cut_rect(12,9,587,287,13)
    inner = cut_rect(31,71,568,266,7)
    im = Image.new('RGBA',(W,H))
    shadow = mask([(x,y+5) for x,y in outer]).filter(ImageFilter.GaussianBlur(3))
    shade = Image.new('RGBA',(W,H),(0,0,0,0)); shade.putalpha(shadow.point(lambda x:int(x*.65))); im.alpha_composite(shade)
    im.paste(cloth,(0,0),mask(outer))
    d=ImageDraw.Draw(im)
    d.line(outer+[outer[0]],fill='#100d0b',width=3)
    bevel=cut_rect(17,14,582,282,11); d.line(bevel+[bevel[0]],fill='#8b765b',width=2)
    seam=cut_rect(22,19,577,277,9)
    for a,b in zip(seam,seam[1:]+seam[:1]):
        x,y=a; dx,dy=b[0]-x,b[1]-y; length=(dx*dx+dy*dy)**.5
        for i in range(0,int(length),9):
            end=min(i+4,length); d.line((x+dx*i/length,y+dy*i/length,x+dx*end/length,y+dy*end/length),fill='#b5a080',width=1)
    lip=cut_rect(27,67,572,270,9); d.polygon(lip,fill='#1d1510')
    im.paste(paper,(0,0),mask(inner))
    d=ImageDraw.Draw(im); d.line(inner+[inner[0]],fill='#8b6a43',width=2)
    d.line((34,62,565,62),fill='#a28c6b',width=1)
    return im

if __name__ == '__main__':
    p=argparse.ArgumentParser(); p.add_argument('--root',type=Path,required=True); p.add_argument('--output',type=Path,required=True); a=p.parse_args()
    if a.output.exists(): raise FileExistsError(a.output)
    a.output.parent.mkdir(parents=True,exist_ok=True)
    build(a.root).save(a.output)
