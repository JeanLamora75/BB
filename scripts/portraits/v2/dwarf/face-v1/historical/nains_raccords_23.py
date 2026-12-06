from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, itertools as it, hashlib,json,zipfile,io
p=Path(__file__).parent; sha=lambda b:hashlib.sha256(b).hexdigest()
z=zipfile.ZipFile(p/'nains_qualification_23.zip'); old=json.loads(z.read('nains_qualification_23.json')); raw={Path(n).name.split('-')[0]:z.read(n) for n in z.namelist() if n.endswith('-layer.png')}; assert {k:sha(v) for k,v in raw.items()}==old['layers']; basebytes=z.read('reprise_yeux_lot/base-512.png'); assert sha(basebytes)==old['base_sha256']; base=Image.open(io.BytesIO(basebytes)).convert('RGBA'); layers={k:Image.open(io.BytesIO(v)).convert('RGBA') for k,v in raw.items()}; ids={k:sorted(i for i in raw if i.startswith(k)) for k in 'ENBS'}; alpha={k:np.asarray(v.getchannel('A')) for k,v in layers.items()}; bounds={k:tuple(np.where(a>=128)[0][[0,-1]]) for k,a in alpha.items()}; bounds={k:(int(min(np.where(a>=128)[0])),int(max(np.where(a>=128)[0]))) for k,a in alpha.items()}
def shifted(i,dy):
 im=Image.new('RGBA',(512,512)); im.paste(layers[i],(0,dy));return im
# Anchor rules: preserve original components; bring brows nearer and mouths slightly upward, with bounded shifts.
bs={(e,s):max(0,min(7,bounds[e][0]-bounds[s][1]-3)) for e,s in it.product(ids['E'],ids['S'])}; mb={(n,b):max(-7,min(0,bounds[n][1]+7-bounds[b][0])) for n,b in it.product(ids['N'],ids['B'])}
# compare order variants on actual orbital junction. Eye priority when nose overlaps its support at threshold.
orders={}; ordertest={}
for e,n in it.product(ids['E'],ids['N']):
 a=base.copy();a.alpha_composite(layers[e]);a.alpha_composite(layers[n]);b=base.copy();b.alpha_composite(layers[n]);b.alpha_composite(layers[e]); overlap=int(np.count_nonzero((alpha[e]>=64)&(alpha[n]>=64))); orders[e,n]= 'NE' if overlap>=10 else 'EN'; ordertest[e,n]=(a,b,overlap)
def compose(c,new=False):
 e,n,b,s=c; im=base.copy();order=orders[e,n] if new else 'EN';
 for k in order:im.alpha_composite(layers[e if k=='E' else n]);
 im.alpha_composite(shifted(b,mb[n,b]) if new else layers[b]); im.alpha_composite(shifted(s,bs[e,s]) if new else layers[s]);return im
records=[]; prior={tuple(r['ids']):r for r in old['records']}; cache={(i,d):np.asarray(shifted(i,d).getchannel('A'))>=64 for i in raw for d in (range(-7,1) if i.startswith('B') else range(8) if i.startswith('S') else [0])};
for c in it.product(*ids.values()):
 e,n,b,s=c; before=compose(c); assert sha(before.tobytes())==prior[c]['rgba_sha256']; after=compose(c,True); m=[cache[e,0],cache[n,0],cache[b,mb[n,b]],cache[s,bs[e,s]]]; overlap=sum(int(np.count_nonzero(x&y)) for x,y in it.combinations(m,2)); records.append(dict(ids=c,before=sha(before.tobytes()),after=sha(after.tobytes()),overlap_before=prior[c]['overlap_pixels_pairwise'],overlap_after=overlap,order=orders[e,n],mouth_dy=mb[n,b],brow_dy=bs[e,s]))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
# 12 diverse cases and 12 worst original cases, compare full images cropped for facial detail.
sel=[]
for j in range(12):
 c=(ids['E'][j%5],ids['N'][j%6],ids['B'][(j+j//6)%6],ids['S'][(j*5+j//6)%6]);sel.append(next(r for r in records if tuple(r['ids'])==c))
for r in sorted(records,key=lambda r:r['overlap_before'],reverse=True):
 if r not in sel and len(sel)<24:sel.append(r)
paths=[]
for page in range(3):
 board=Image.new('RGB',(4*270,4*290),'#eeeae5');d=ImageDraw.Draw(board)
 for j,r in enumerate(sel[page*8:page*8+8]):
  x=(j%2)*540;y=(j//2)*290; c=r['ids'];d.text((x+5,y+4),' '.join(c),font=font,fill='black');d.text((x+5,y+23),'Avant',font=font,fill='black');d.text((x+275,y+23),f"Après {r['order']} B{r['mouth_dy']:+} S{r['brow_dy']:+}",font=font,fill='black');
  for k,new in enumerate([False,True]):board.paste(compose(c,new).convert('RGB').crop((145,125,370,350)).resize((250,250)),(x+k*270+5,y+40))
 f=p/f'nains_raccords23_comparatif_{page+1}.png';board.save(f);paths.append(f)
report=dict(status='exploratory',assets=old['layers'],base=old['base_sha256'],orders={'/'.join(k):v for k,v in orders.items()},mouth_offsets={'/'.join(k):v for k,v in mb.items()},brow_offsets={'/'.join(k):v for k,v in bs.items()},records=records)
f=p/'nains_raccords23_rapport.json';f.write_text(json.dumps(report,indent=2));
with zipfile.ZipFile(p/'nains_raccords23_candidats.zip','w',zipfile.ZIP_DEFLATED) as out:
 for x in [p/'nains_qualification_23.zip',Path(__file__),f,*paths]:out.write(x,x.name)
print('orders NE',sum(v=='NE' for v in orders.values()),'mouth',sum(v!=0 for v in mb.values()),'brow',sum(v!=0 for v in bs.values()),'changed',sum(r['before']!=r['after'] for r in records),'distinct',len(set(r['after'] for r in records)),'overlap before/after',sum(r['overlap_before']>0 for r in records),sum(r['overlap_after']>0 for r in records),'pixels',sum(r['overlap_before'] for r in records),sum(r['overlap_after'] for r in records))
