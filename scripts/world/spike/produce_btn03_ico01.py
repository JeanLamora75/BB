"""WM-DA05: deterministic variants of approved BTN03 and editable vector icons.
Requires Pillow 12.3.0 and CairoSVG 2.8.2. No generated typography.
Run from repository root with --root . (overwrites derived files only).
"""
from pathlib import Path
import argparse, hashlib, json
from PIL import Image, ImageEnhance, ImageDraw, ImageFont
import cairosvg

STEM = 'BTN03-bouton-cartographique'
SIZE = 192
ICONS = {
    'zoom-plus': '<circle cx="21" cy="21" r="12"/><path d="M30 30l11 11M15 21h12m-6-6v12"/>',
    'zoom-moins': '<circle cx="21" cy="21" r="12"/><path d="M30 30l11 11M15 21h12"/>',
    'recentrer': '<circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="4"/><path d="M24 5v8m0 22v8M5 24h8m22 0h8"/>',
    'gauche': '<path d="M39 24H10m13-13L10 24l13 13"/>',
    'droite': '<path d="M9 24h29M25 11l13 13-13 13"/>',
    'haut': '<path d="M24 39V10M11 23l13-13 13 13"/>',
    'bas': '<path d="M24 9v29M11 25l13 13 13-13"/>',
    'aide': '<path d="M16 17a8 8 0 1 1 12 7c-3 2-4 4-4 7"/><circle cx="24" cy="38" r="1.5" fill="currentColor"/>'
}

def tone(base, light=1, saturation=1, tint=None, weight=0):
    rgb=ImageEnhance.Brightness(base.convert('RGB')).enhance(light)
    rgb=ImageEnhance.Color(rgb).enhance(saturation)
    if tint: rgb=Image.blend(rgb,Image.new('RGB',rgb.size,tint),weight)
    rgb.putalpha(base.getchannel('A'))
    return rgb

def poly(draw, bounds, color, width):
    l,t,r,b=bounds; c=13
    pts=[(l+c,t),(r-c,t),(r,t+c),(r,b-c),(r-c,b),(l+c,b),(l,b-c),(l,t+c)]
    draw.line(pts+[pts[0]], fill=color,width=width,joint='curve')

def build(root):
    orn=root/'assets/world/ornaments'; source=orn/f'{STEM}-source.png'
    im=Image.open(source).convert('RGBA'); base=im.resize((SIZE,SIZE),Image.Resampling.LANCZOS)
    # Preserve the source framing and its alpha for every surface state.
    selected=tone(base,1.04,1.08,(176,121,50),.06)
    ring=Image.new('RGBA',base.size); poly(ImageDraw.Draw(ring),(19,19,172,172),'#f4cb76',3)
    ring.putalpha(Image.composite(ring.getchannel('A'),Image.new('L',base.size),base.getchannel('A')))
    selected=Image.alpha_composite(selected,ring); selected.putalpha(base.getchannel('A'))
    focus=Image.new('RGBA',base.size); d=ImageDraw.Draw(focus)
    poly(d,(6,6,185,185),'#24170e',6); poly(d,(6,6,185,185),'#fff0c2',3)
    imgs={'normal':base,'survole':tone(base,1.15,1.05),'presse':tone(base,.76,.95),'selectionne':selected,'desactive':tone(base,.83,.15),'focus-overlay':focus}
    paths=[]
    for key,img in imgs.items():
        p=orn/(STEM+('' if key=='normal' else '-'+key)+'.png'); img.save(p,optimize=True); paths.append(p)
    for key,body in ICONS.items():
        svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><g color="#F4DCAA" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#24170e" stroke-width="6">{body}</g><g stroke="currentColor" stroke-width="3.4">{body}</g></g></svg>'''
        p=orn/f'ICO01-{key}.svg'; p.write_text(svg+'\n',encoding='utf-8'); paths.append(p)
        q=p.with_suffix('.png'); cairosvg.svg2png(bytestring=svg.encode(),write_to=str(q),output_width=96,output_height=96); paths.append(q)
    return imgs,paths

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--root',type=Path,default=Path('.')); args=p.parse_args(); build(args.root)
