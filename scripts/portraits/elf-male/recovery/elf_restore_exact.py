from pathlib import Path
import hashlib,json,zipfile,io
from PIL import Image
r=Path('/mnt/data'); o=r/'elf_recovery_exact';o.mkdir(exist_ok=True)
a=json.loads((r/'elf_ELF06D_audit.json').read_text());m=json.loads((r/'elf_ELF06C_audit.json').read_text());expected={x['sha256']:('calques/'+x['id']+'.png',x) for x in a['assets']};expected.update({x['sha256']:('masques/'+x['id']+'_'+x['type']+'.png',x) for x in m['masks']}); assert len(expected)==93
hits={}; n=0
def check(b,src):
 global n
 n+=1;h=hashlib.sha256(b).hexdigest()
 if h in expected:
  name,x=expected[h]; im=Image.open(io.BytesIO(b));assert im.size==(512,512) and im.mode==('RGBA' if name.startswith('calques') else 'L');p=o/name;p.parent.mkdir(exist_ok=True);p.write_bytes(b);hits[name]={'sha256':h,'source':src}
for p in r.rglob('*.png'):
 if o not in p.parents:check(p.read_bytes(),str(p.relative_to(r)))
for p in r.rglob('*.zip'):
 if o in p.parents or p.name=='elf_recovery_exact.zip':continue
 with zipfile.ZipFile(p) as z:
  for name in z.namelist():
   if name.lower().endswith('.png'):check(z.read(name),str(p.relative_to(r))+'::'+name)
missing=[{'file':name,'sha256':h} for h,(name,x) in expected.items() if name not in hits];report={'scanned_pngs':n,'found':hits,'missing':missing};(o/'audit.json').write_text(json.dumps(report,indent=2));
with zipfile.ZipFile(r/'elf_recovery_exact.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in o.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(o))
print(n,len(hits),hits, 'missing',len(missing))
