from pathlib import Path
import argparse,hashlib,json
from PIL import Image,ImageDraw,ImageFont,ImageChops
from adaptive_v2 import compose,support
p=argparse.ArgumentParser();p.add_argument('assets',type=Path);p.add_argument('b03',type=Path);p.add_argument('profiles',type=Path);p.add_argument('--output',type=Path,default=Path(__file__).parent);a=p.parse_args(); A=a.assets; O=a.output; O.mkdir(exist_ok=True,parents=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
bp=A/'base/human-male-base-original.png'; expected='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'; assert sha(bp)==expected
base=Image.open(bp).resize((512,512),Image.Resampling.LANCZOS); sources={bp:sha(bp)}
def load(p): sources[p]=sha(p); return Image.open(p).copy()
for group,id in [('eyes','E01'),('eyebrows','S01'),('noses','N01')]:
 im=load(A/f'parts/{group}/{id}-layer.png');base.alpha_composite(im)
 if group=='noses': nose=support(im.getchannel('A'))
styles=[None]+sorted((A/'parts/facial-hair/historical/v3').glob('*.png')); assert len(styles)==14
rows=[]; font=ImageFont.truetype('DejaVuSans.ttf',16); sheet=Image.new('RGB',(960,860),'#eeeae4');d=ImageDraw.Draw(sheet);d.text((12,8),'Comparatif exploratoire : brut / protection ouverture + nez',font=font,fill='black')
for i in range(1,11):
 k=f'B{i:02}'; mouth=load(a.b03 if i==3 else A/f'parts/mouths/{k}-layer.png'); essential=load(a.profiles/f'masks/{k}-essential-candidate.png'); opening=load(a.profiles/f'masks/{k}-opening-candidate.png'); ref=base.copy();ref.alpha_composite(mouth)
 for style in styles:
  hair={} if style is None else {'historical-fused':load(style)}
  raw=ref.copy()
  for im in hair.values():raw.alpha_composite(im)
  out,audit=compose(base,mouth,essential,opening,hair,nose,exploratory=True)
  name=style.stem if style else 'rase'; rows.append(dict(mouth=k,style=name,**audit))
  if i in (3,7,10) and name in ('courte','barbe-moustache-epaisse'):
   col=0 if name=='courte' else 1; row=(3,7,10).index(i); x=col*480;y=30+row*275
   d.text((x+10,y),f'{k} / {name}',font=font,fill='black')
   for j,img in enumerate((raw,out)):
    crop=img.crop((166,205,346,385)).resize((220,220));sheet.paste(crop,(x+8+j*235,y+25),crop);d.text((x+8+j*235,y+248),('Brut','V2')[j],font=font,fill='black')
assert all(sha(p)==h for p,h in sources.items());assert len(rows)==140
sheet.save(O/'comparatif.png');(O/'audit.json').write_text(json.dumps({'scope':'exploratory, historical fused assets, candidate full-alpha masks, N01 only; no artistic homologation','source_sha256':{str(p):h for p,h in sources.items()},'tests':rows},indent=2));print(len(rows),sum(r['protected_changed'] for r in rows),sum(r['outside_changed'] for r in rows))
