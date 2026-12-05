from pathlib import Path
import hashlib,json,zipfile,io
from PIL import Image,ImageDraw
import numpy as np
r=Path('/mnt/data'); prior=r/'elf_recovery_stage3'; a=json.loads((prior/'recovery_report.json').read_text()); missing=a['missing_facial']; expected={v:k for k,v in missing.items()}; found={}; checked=0
sha=lambda b:hashlib.sha256(b).hexdigest()
def check(b,src):
 global checked
 checked+=1;h=sha(b)
 if h in expected and expected[h] not in found:found[expected[h]]=(b,src); print('EXACT',expected[h],src)
for p in r.rglob('*.png'):
 try:check(p.read_bytes(),str(p.relative_to(r)))
 except OSError:pass
for p in r.glob('*.zip'):
 with zipfile.ZipFile(p) as z:
  for n in z.namelist():
   if n.lower().endswith('.png'):check(z.read(n),p.name+'::'+n)
# Recover original first-lot iris masks if the historical eye correction did not alter iris interior.
s=(r/'elf_ELF02_refine.py').read_text(); ns={};exec(s[s.index('P='):s.index('font=')],ns)
with zipfile.ZipFile(r/'elf_male_candidates.zip') as z:
 for i in range(1,6):
  k=f'E{i:02}'; arr=np.array(Image.open(io.BytesIO(z.read(f'eyes/{k}.png'))).convert('RGBA')); lum=arr[:,:,:3].astype(float)@np.array([.299,.587,.114]); m=np.zeros((512,512),np.uint8)
  for j,poly in enumerate(ns['P'][i-1]):
   x=207 if j==0 else 267;w=37 if j==0 else 38;t=Image.new('L',(w*4,104));ImageDraw.Draw(t).polygon(poly,fill=255);m[198:224,x:x+w]=np.asarray(t).reshape(26,4,w,4).min(axis=(1,3))
  m=np.minimum(np.where((lum>=65)&(lum<=185)&(arr[:,:,3]>=245),m,0).astype(np.uint8),arr[:,:,3]); b=io.BytesIO();Image.fromarray(m).save(b,format='PNG');check(b.getvalue(),f'ELF02 replay initial {k}')
out=r/'elf_recovery_stage4_report.json';out.write_text(json.dumps({'checked':checked,'new_exact':{k:{'sha256':sha(b),'source':s} for k,(b,s) in found.items()},'remaining':{k:v for k,v in missing.items() if k not in found}},indent=2)); print('checked',checked,'found',len(found));
if found:
 with zipfile.ZipFile(r/'BB-elf-male-recovery-stage4.zip','w',zipfile.ZIP_DEFLATED) as z:
  for k,(b,s) in found.items():
   n=Path(k).stem; c={'E':'eyes','S':'eyebrows','N':'noses','B':'mouths'}[n[0]]; fn=n+'-layer.png' if k.startswith('calques/') else n.replace('_','-')+'.png'; z.writestr(f'assets/portraits/species/elf/male/{"parts" if k.startswith("calques/") else "masks"}/{c}/{fn}',b)
  z.write(out,'_bmad-output/test-artifacts/portraits/elf-male/recovery/stage4-report.json');z.write(__file__,'scripts/portraits/elf-male/recovery/elf_recovery_stage4.py')
