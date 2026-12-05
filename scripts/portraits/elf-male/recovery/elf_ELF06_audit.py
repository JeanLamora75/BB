from pathlib import Path
from PIL import Image
import numpy as np,json,hashlib
r=Path('/mnt/data'); reg=json.loads((r/'elf_ELF05_resolved/anchors.json').read_text()); sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
rows=[]; points=0; bad=[]; maskrows=[]
for k,v in reg['assets'].items():
 p=r/v['source']; im=Image.open(p); a=np.array(im.convert('RGBA'))[:,:,3]; rows.append(dict(id=k,hash_ok=sha(p)==v['sha256'],format=im.format,mode=im.mode,size=im.size,transparent=bool((a==0).any()),nonempty=bool(a.any())))
 for name,pt in v['anchors'].items():
  x,y=map(lambda z:int(round(z)),pt['px512']); points+=1
  if not (0<=x<512 and 0<=y<512 and a[y,x]>0):bad.append([k,name,x,y])
 paths=[]
 if k.startswith('E'):paths=[('iris',r/'elf_ELF02_refined/masks'/f'{k}_iris.png')]
 if k.startswith('S'):paths=[('recolor',r/'elf_ELF03_refined/masks'/f'{k}_recolor.png')]
 if k.startswith('B'):paths=[(t,r/'elf_ELF04_refined'/f'masks_{t}'/f'{k}_{t}.png') for t in ['essential','opening']]
 mm={}
 for t,q in paths:
  m=np.array(Image.open(q).convert('L')); mm[t]=m; maskrows.append(dict(id=k,type=t,size=list(m.shape),sha256=sha(q),pixels=int((m>0).sum()),outside_alpha=int(((m>0)&(a==0)).sum()),above_alpha=int((m>a).sum()),partial_source=int(((m>0)&(a<255)).sum()),partial_mask=int(((m>0)&(m<255)).sum())))
 if 'opening' in mm:maskrows[-1]['outside_essential']=int(((mm['opening']>0)&(mm['essential']==0)).sum())
base=r/reg['template']['path']; result=dict(template_hash_ok=sha(base)==reg['template']['sha256'],template_size=Image.open(base).size,assets=rows,points=points,bad_points=bad,masks=maskrows)
(r/'elf_ELF06_checks.json').write_text(json.dumps(result,indent=2)); print('assets',len(rows),'valid',sum(x['hash_ok'] and x['format']=='PNG' and x['mode']=='RGBA' and x['size']==(512,512) and x['transparent'] and x['nonempty'] for x in rows),'template',result['template_hash_ok'],result['template_size'],'points',points,'bad',bad,'masks',len(maskrows)); print('outside alpha',[(x['id'],x['type'],x['outside_alpha']) for x in maskrows if x['outside_alpha']]); print('mouths', [x for x in maskrows if x['id'].startswith('B')]); print('above alpha',[(x['id'],x['type'],x['above_alpha']) for x in maskrows if x['above_alpha']])
