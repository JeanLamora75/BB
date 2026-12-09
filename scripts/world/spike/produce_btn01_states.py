"""BTN01 V1 states; exploratory World Map artwork, not runtime code."""
import argparse
import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps, ImageEnhance

BASE_SHA = '2bfd2ce0a99bee3a95c0b9b8c18ad4ee1c8557c1a79ed029619cc40508279b67'
STEM = 'BTN01-bouton-action-principal'

def tone(base, brightness, saturation=1.0, tint=None, weight=0):
    rgb = ImageEnhance.Brightness(base.convert('RGB')).enhance(brightness)
    rgb = ImageEnhance.Color(rgb).enhance(saturation)
    if tint is not None:
        rgb = Image.blend(rgb, Image.new('RGB', rgb.size, tint), weight)
    rgb.putalpha(base.getchannel('A'))
    return rgb

def outline(im, bounds, cut, color, width):
    x0,y0,x1,y1=bounds
    p=[(x0+cut,y0),(x1-cut,y0),(x1,y0+cut),(x1,y1-cut),(x1-cut,y1),(x0+cut,y1),(x0,y1-cut),(x0,y0+cut)]
    ImageDraw.Draw(im).line(p+[p[0]],fill=color,width=width)

def build(base):
    hover=tone(base,1.10,1.04)
    outline(hover,(8,9,311,82),14,'#d7ad72',2)
    pressed=tone(base,.80,.95)
    d=ImageDraw.Draw(pressed)
    d.line((29,19,290,19),fill='#49331e',width=3)
    d.line((29,72,290,72),fill='#bc9762',width=2)
    selected=tone(base,1.0,1.08,'#b67d35',.08)
    outline(selected,(8,9,311,82),14,'#cf963d',3)
    d=ImageDraw.Draw(selected)
    d.line((20,31,20,60),fill='#92541c',width=3)
    d.line((299,31,299,60),fill='#92541c',width=3)
    disabled=tone(base,.83,.16,'#938b7e',.17)
    focus=Image.new('RGBA',base.size)
    outline(focus,(2,3,317,89),18,'#21160c',4)
    outline(focus,(2,3,317,89),18,'#fff0c2',2)
    return {'survole':hover,'presse':pressed,'selectionne':selected,'desactive':disabled,'focus-overlay':focus}

if __name__ == '__main__':
    p=argparse.ArgumentParser(); p.add_argument('--base',type=Path,required=True); p.add_argument('--output-dir',type=Path,required=True); a=p.parse_args()
    if hashlib.sha256(a.base.read_bytes()).hexdigest()!=BASE_SHA: raise ValueError('BTN01 original hash mismatch')
    outputs=build(Image.open(a.base).convert('RGBA'))
    paths={k:a.output_dir/f'{STEM}-{k}.png' for k in outputs}
    if any(p.exists() for p in paths.values()): raise FileExistsError('Refusing to overwrite state asset')
    a.output_dir.mkdir(parents=True,exist_ok=True)
    for k,img in outputs.items(): img.save(paths[k])
