from pathlib import Path
import hashlib,json,shutil,zipfile
from PIL import Image,ImageDraw
import numpy as np
r=Path('/mnt/data'); w=r/'elf_replay_workspace';out=r/'elf_recovered_replay';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
a=json.loads((r/'elf_ELF06D_audit.json').read_text());m=json.loads((r/'elf_ELF06C_audit.json').read_text());expected={x['id']:x['sha256'] for x in a['assets']};ms={(x['id'],x['type']):x['sha256'] for x in m['masks']};print('mask types',set(t for k,t in ms)); report={}
# Run exact historical mouth mask code only on recovered pre-opacity B07-B09.
s=(r/'elf_ELF04_refine.py').read_text().replace("Path('/mnt/data')",f'Path({str(w)!r})').replace('for i,(upper,lower,seam) in enumerate(points,1):','for i,(upper,lower,seam) in enumerate(points,1):\n if i<7: continue');exec(compile(s,'historical_mouth_masks','exec'),{})
for i in range(7,10):
 k=f'B{i:02}';p=w/'elf_lot3_revision/calques'/f'{k}.png';a=np.array(Image.open(p));mp=w/'elf_ELF04_refined/masks_essential'/f'{k}_essential.png';a[:,:,3][np.array(Image.open(mp))>0]=255;q=w/f'{k}.png';Image.fromarray(a).save(q);report[k]=sha(q)==expected[k];
 if report[k]:shutil.copy2(q,out/q.name)
# Iris historical script only for 4 recovered eyes.
s=(r/'elf_ELF02_refine.py').read_text().replace("Path('/mnt/data')",f'Path({str(w)!r})').replace('for i,polys in enumerate(P,1):','for i,polys in enumerate(P,1):\n if i<11: continue');exec(compile(s,'historical_iris_masks','exec'),{})
# Compare every reproduced PNG with final audit, then package verified files only.
lookup={v:f'calques/{k}.png' for k,v in expected.items()};lookup.update({v:f'masques/{k}_{t}.png' for (k,t),v in ms.items()});hits={}; dest=r/'elf_recovery_consolidated';dest.mkdir(exist_ok=True)
for d in [w,r/'elf_recovery_exact',out]:
 for p in d.rglob('*.png'):
  h=sha(p)
  if h in lookup:
   name=lookup[h];q=dest/name;q.parent.mkdir(exist_ok=True);shutil.copy2(p,q);hits[name]=h
missing={name:h for h,name in lookup.items() if name not in hits};(dest/'audit.json').write_text(json.dumps({'verified':hits,'missing':missing,'mouth_replay':report},indent=2));
with zipfile.ZipFile(r/'elf_recovery_consolidated.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in dest.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(dest))
print('VERIFIED',len(hits),list(hits),'MISSING',len(missing),'mouth',report)
