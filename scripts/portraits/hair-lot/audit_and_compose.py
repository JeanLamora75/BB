from pathlib import Path
from PIL import Image, ImageDraw
import hashlib, json, numpy as np
R=Path(__file__).resolve().parents[3]
A=R/'assets/portraits/species/human/male'
O=R/'_bmad-output/test-artifacts/portraits/hair-lot'; O.mkdir(parents=True,exist_ok=True)
V=['C01', 'C02', 'C03', 'C04', 'C05', 'C06-v2', 'C07-v4', 'C08-v8', 'C09', 'C10-v2', 'C11', 'C12-v6', 'C13']
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
bp=A/'base/human-male-base-original.png'; before=sha(bp); assert before=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
ear=np.array(Image.open(O/'reference-ear-mask.png').convert('L'))>0
combos=[('S01','E01','N01','B03'),('S03','E04','N05','B10'),('S06','E03','N09','B08')]
faces=[]
for ids in combos:
 f=base.copy(); m=np.zeros((512,512),bool)
 for folder,k in zip(['eyebrows','eyes','noses','mouths'],ids):
  l=Image.open(A/'parts'/folder/(k+'-layer.png')).convert('RGBA'); assert l.size==(512,512); f.alpha_composite(l); m|=np.array(l)[:,:,3]>0
 faces.append((f,m))
report=[]; sheet=Image.new('RGB',(5*320,3*350),'#f4f2ee'); d=ImageDraw.Draw(sheet)
for j,v in enumerate(V):
 p=A/'parts/hair'/(v+'-layer.png'); l=Image.open(p); assert l.size==(512,512) and l.mode=='RGBA'; a=np.array(l)[:,:,3]; assert np.array_equal(a,np.array(Image.open(A/'masks/hair'/(v+'-alpha-mask.png')))); checks=[]
 for i,(f,m) in enumerate(faces,1):
  c=f.copy(); c.alpha_composite(l); diff=np.any(np.array(c)!=np.array(f),axis=2); outside=int((diff&(a==0)).sum()); assert outside==0
  dest=O/'assemblages'/v; dest.mkdir(parents=True,exist_ok=True); c.save(dest/f'portrait-{i}.png'); checks.append({'face':i,'outside':outside,'feature_overlap':int(((a>0)&m).sum()),'ear_changed':int((diff&ear).sum())})
  if i==1:
   x=j%5*320;y=j//5*350;sheet.paste(c.resize((320,320),Image.Resampling.LANCZOS),(x,y));d.text((x+12,y+326),v,fill='black')
 report.append({'id':v,'sha256':sha(p),'bbox':l.getchannel('A').getbbox(),'checks':checks,'artistic':'validated','technical':'partial'})
assert sha(bp)==before
sheet.save(O/'catalogue-13.png');(O/'audit-lot.json').write_text(json.dumps({'base_before':before,'base_after':sha(bp),'tests':report,'scope':'39 exploratory combinations; ear coverage may be intentional; no full compatibility or tint certification'},indent=2),encoding='utf-8')
