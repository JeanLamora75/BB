from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance, ImageFilter, ImageDraw, ImageFont, ImageChops
import json, hashlib, zipfile, math

P = Path('/mnt/data')
ROOT = P/'BB-WORLD-WL03-livraison'
OUT = P/'WL03-C05-V2'
OUT.mkdir(exist_ok=True)

sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
cat = json.loads((ROOT/'scripts/world/catalogues/wl03.json').read_text())
res = {r['id']: r for r in cat['resources']}
parch_path = ROOT/res['B01-P02']['preferred']['path']
compass_path = ROOT/res['B05-O01']['preferred']['path']
lock_path = ROOT/res['B05-O08']['preferred']['path']
parch = Image.open(parch_path).convert('RGB')
compass = Image.open(compass_path).convert('RGBA')
lock = Image.open(lock_path).convert('RGBA')

cards = {
    'R00': {'name':'Monde','src':P/'WL03-B06-V3-monde.png','version':'B06-V3','kind':'world'},
    'R01': {'name':'Pacifique','src':P/'WL03-B07-V3-pacifique.png','version':'B07-V3','kind':'region','profile':'early'},
    'R02': {'name':'Rocheuses','src':P/'WL03-C01/R02.png','version':'C01','kind':'region','profile':'early'},
    'R03': {'name':'Sud-Ouest','src':P/'WL03-C01/R03.png','version':'C01','kind':'region','profile':'early'},
    'R04': {'name':'Grandes Plaines','src':P/'WL03-C01/R04.png','version':'C01','kind':'region','profile':'early'},
    'R05': {'name':'Golfe du Mexique','src':P/'WL03-C02-V2/R05.png','version':'C02-V2','kind':'region','profile':'mid'},
    'R06': {'name':'Grands Lacs','src':P/'WL03-C02-V2/R06.png','version':'C02-V2','kind':'region','profile':'mid'},
    'R07': {'name':'Centre-Est','src':P/'WL03-C02-V2/R07.png','version':'C02-V2','kind':'region','profile':'mid'},
    'R08': {'name':'Sud-Est','src':P/'WL03-C03-V2/R08.png','version':'C03-V2','kind':'region','profile':'late'},
    'R09': {'name':'Atlantique central','src':P/'WL03-C03-V2/R09.png','version':'C03-V2','kind':'region','profile':'late'},
    'R10': {'name':'Nord-Est','src':P/'WL03-C03-V2/R10.png','version':'C03-V2','kind':'region','profile':'late'},
    'R11': {'name':'Alaska','src':P/'WL03-C04-V2/R11.png','version':'C04-V2','kind':'region','profile':'late'},
    'R12': {'name':'Hawaï','src':P/'WL03-C04-V2/R12.png','version':'C04-V2','kind':'region','profile':'late'},
}
for c in cards.values():
    assert c['src'].exists(), c['src']

fontb = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', n)
font  = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n)

def crop_alpha(im):
    a = im.getchannel('A')
    b = a.point(lambda v:255 if v>8 else 0).getbbox()
    return im.crop(b) if b else im

compass = crop_alpha(compass)
lock = crop_alpha(lock)

# Helper for edge reinforcement

def reinforce_edges(rgb, strength=0.22):
    gray = ImageOps.grayscale(rgb)
    edge = gray.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(0.5))
    edge = ImageOps.invert(edge)
    edge = ImageEnhance.Contrast(edge).enhance(2.0)
    edge_rgb = Image.merge('RGB', (edge, edge, edge))
    mixed = ImageChops.multiply(rgb, Image.blend(Image.new('RGB', rgb.size, 'white'), edge_rgb, strength))
    return mixed

# subtle parchment overlay to harmonize texture

def apply_parchment_overlay(rgb, amount=0.10):
    tex = ImageOps.fit(parch, rgb.size, method=Image.Resampling.LANCZOS)
    tex = ImageEnhance.Contrast(tex).enhance(1.08)
    tex = ImageEnhance.Color(tex).enhance(0.75)
    mult = ImageChops.multiply(rgb, tex)
    return Image.blend(rgb, mult, amount)


def add_common_ornaments(im_rgba, code, name, kind='region'):
    w,h = im_rgba.size
    draw = ImageDraw.Draw(im_rgba)
    # subtle common inner border
    margin = max(8, min(w,h)//90)
    draw.rounded_rectangle((margin, margin, w-margin-1, h-margin-1), radius=12, outline=(53,40,29,160), width=2)
    # tiny compass top-left outside critical map area
    comp_w = max(42, min(w,h)//22)
    c = compass.resize((comp_w, round(compass.height*comp_w/compass.width)), Image.Resampling.LANCZOS)
    alpha = c.getchannel('A').point(lambda v: int(v*0.38))
    c.putalpha(alpha)
    im_rgba.alpha_composite(c, (margin+8, margin+8))
    # world gets a subtle lock icon near legend area to echo locked regions, regions get no lock
    if kind=='world':
        lk_w=max(34, min(w,h)//28)
        lk=lock.resize((lk_w, round(lock.height*lk_w/lock.width)), Image.Resampling.LANCZOS)
        lk.putalpha(lk.getchannel('A').point(lambda v:int(v*0.22)))
        im_rgba.alpha_composite(lk, (w-margin-lk.width-8, margin+12))
    return im_rgba

profiles = {
    'world': dict(texture=0.08, sat=1.02, cont=1.08, sharp=1.15, edge=0.18, bright=1.01),
    'early': dict(texture=0.14, sat=1.04, cont=1.10, sharp=1.18, edge=0.22, bright=1.02),
    'mid':   dict(texture=0.11, sat=1.03, cont=1.08, sharp=1.16, edge=0.20, bright=1.01),
    'late':  dict(texture=0.09, sat=1.02, cont=1.07, sharp=1.13, edge=0.18, bright=1.00),
}

records=[]
for code,info in cards.items():
    src = info['src']
    im = Image.open(src).convert('RGBA')
    orig = im.copy()
    prof = profiles['world' if info['kind']=='world' else info['profile']]
    rgb = im.convert('RGB')
    rgb = ImageEnhance.Brightness(rgb).enhance(prof['bright'])
    rgb = ImageEnhance.Contrast(rgb).enhance(prof['cont'])
    rgb = ImageEnhance.Color(rgb).enhance(prof['sat'])
    rgb = reinforce_edges(rgb, prof['edge'])
    rgb = apply_parchment_overlay(rgb, prof['texture'])
    rgb = rgb.filter(ImageFilter.UnsharpMask(radius=1.3, percent=int(prof['sharp']*100), threshold=2))
    # slight warm grade for common palette
    warm = Image.new('RGB', rgb.size, '#e4cfa4')
    rgb = Image.blend(rgb, warm, 0.045)
    out = rgb.convert('RGBA')
    out = add_common_ornaments(out, code, info['name'], info['kind'])
    # preserve original size and layout
    out_path = OUT / f'{code}.png'
    out.convert('RGB').save(out_path, quality=95)
    thumb = out.copy(); thumb.thumbnail((900,900), Image.Resampling.LANCZOS); thumb.convert('RGB').save(OUT/f'{code}-apercu.jpg', quality=90)
    records.append({
        'code':code, 'name':info['name'], 'source_version':info['version'], 'kind':info['kind'],
        'source_path':str(src), 'source_sha256':sha(src), 'output_sha256':sha(out_path), 'dimensions':list(out.size),
        'operations':{
            'brightness':prof['bright'], 'contrast':prof['cont'], 'saturation':prof['sat'],
            'parchment_overlay':prof['texture'], 'edge_reinforcement':prof['edge'],
            'unsharp_percent':int(prof['sharp']*100), 'common_inner_border':True, 'common_ornament':True
        }
    })

# build harmonized atlas sheet
board = Image.new('RGB', (2480, 3508), '#eadcc1')
d = ImageDraw.Draw(board)
d.text((80,50), 'BB WORLD LAB — Atlas artistique harmonisé', font=fontb(66), fill='#38291d')
d.text((84,140), 'C05-V2  •  Harmonisation transversale de 13 cartes  •  Sans modification de la géographie ni des destinations', font=font(28), fill='#65543e')
order=['R00','R01','R02','R03','R04','R05','R06','R07','R08','R09','R10','R11','R12']
# first row world wide tile
x,y=60,200
wbox,hbox=2360,620
d.rounded_rectangle((x,y,x+wbox,y+hbox), radius=16, fill='#f4e8ce', outline='#9d8969', width=3)
wm=Image.open(OUT/'R00.png').convert('RGB'); wm.thumbnail((2280,520), Image.Resampling.LANCZOS)
board.paste(wm, (x+(wbox-wm.width)//2, y+70+(520-wm.height)//2))
d.text((x+24,y+18),'R00 — Monde', font=fontb(36), fill='#38291d')
d.text((x+wbox-26,y+20),'B06-V3 → C05-V2', font=font(24), anchor='ra', fill='#65543e')
# 12 regional cards 3 cols x 4 rows
start_y=860
cell_w,cell_h=760,620
for i,code in enumerate(order[1:]):
    col=i%3; row=i//3
    x=60+col*786; y=start_y+row*645
    d.rounded_rectangle((x,y,x+cell_w,y+cell_h), radius=14, fill='#f4e8ce', outline='#9d8969', width=2)
    rec=next(r for r in records if r['code']==code)
    d.text((x+18,y+14), f"{code} — {rec['name']}", font=fontb(30), fill='#38291d')
    d.text((x+cell_w-18,y+16), f"{rec['source_version']} → C05-V2", font=font(18), anchor='ra', fill='#65543e')
    im=Image.open(OUT/f'{code}.png').convert('RGB'); im.thumbnail((720,530), Image.Resampling.LANCZOS)
    board.paste(im,(x+(cell_w-im.width)//2, y+60+(530-im.height)//2))
board.save(OUT/'atlas-regions.jpg', quality=92)
prev=board.copy(); prev.thumbnail((1300,1835), Image.Resampling.LANCZOS); prev.save(OUT/'atlas-apercu.jpg', quality=90)

report={
    'scope':'C05-V2 — harmonisation transversale par post-traitement Python/Pillow, sans déplacement ni recomposition géométrique',
    'source_commit':cat['source_commit'],
    'source_blob':cat['source_blob'],
    'cards':records,
    'limitations':[
        'Les harmonisations agissent sur le rendu raster des cartes validées, sans modifier les coordonnées ni la géométrie source.',
        'La densité décorative a été harmonisée surtout par texture, contraste, contours et cadre commun; aucun nouveau relief topographique n’a été ajouté.',
        'Les cartes C01 ont reçu une harmonisation plus marquée pour se rapprocher des lots plus récents.',
        'Certification BB-GFX V2 non réalisée dans ce spike.'
    ]
}
(OUT/'controle.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
(OUT/'README.md').write_text('# WL03 C05-V2\n\nHarmonisation transversale des 13 cartes par Python/Pillow.\n\nAucune géométrie, destination ou position de marqueur n’a été modifiée. Les PNG source restent conservés ; les fichiers de ce dossier sont des variantes harmonisées pour atlas et validation.\n')
# zip
zip_path=P/'BB-WORLD-WL03-C05-V2-atlas.zip'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED) as z:
    for p in sorted(OUT.iterdir()):
        z.write(p, 'WL03-C05-V2/'+p.name)
    z.write(Path(__file__), 'WL03-C05-V2/scripts/c05_v2.py')
with zipfile.ZipFile(zip_path) as z:
    assert z.testzip() is None
print('done', zip_path, zip_path.stat().st_size)
