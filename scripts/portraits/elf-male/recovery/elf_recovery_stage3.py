from pathlib import Path
import hashlib, json, zipfile, io, shutil
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
from scipy.ndimage import distance_transform_edt
r=Path('/mnt/data');old=r/'elf_recovery_stage2';out=r/'elf_recovery_stage3';out.mkdir(exist_ok=True)
a=json.loads((old/'recovery_report.json').read_text());expected={**a['verified_facial'],**a['missing_facial']};verified=dict(a['verified_facial']);sha=lambda b:hashlib.sha256(b).hexdigest()
for folder in ['facial','coiffures','gabarit','reference']:shutil.copytree(old/folder,out/folder,dirs_exist_ok=True)
for k,h in verified.items():assert sha((out/'facial'/k).read_bytes())==h
anchors=json.loads((r/'elf_ELF05_resolved/anchors.json').read_text())['assets'];z=zipfile.ZipFile(r/'elf_male_candidates.zip'); attempts=0; found=[]
def encode(im):
 b=io.BytesIO();im.save(b,format='PNG');return b.getvalue()
def accept(im,k,h=None):
 global attempts
 attempts+=1;b=encode(im)
 if sha(b)!=(h or expected[k]):return False
 if h is None:
  p=out/'facial'/k;p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(b);verified[k]=sha(b);found.append(k);print('FOUND',k,flush=True)
 return True
# Exact shift, then replay historical lip masks and opacity correction.
script=(r/'elf_ELF04_refine.py').read_text(); ns={'Image':Image};exec(script[script.index('points='):script.index('sha=lambda')],ns)
for i in range(1,4):
 k=f'B{i:02}';im=Image.open(io.BytesIO(z.read(f'mouths/{k}.png'))).convert('RGBA');b=im.getbbox();dst=anchors[k]['alpha_bbox_512_exclusive'];cand=Image.new('RGBA',(512,512));cand.paste(im.crop(b),(dst[0],dst[1]));
 # include whole-canvas translation to preserve invisible RGB
 whole=Image.new('RGBA',(512,512));whole.paste(im,(0,11))
 for c in [cand,whole]:
  if not accept(c,f'calques/{k}.png',anchors[k]['sha256']):continue
  arr=np.array(c);alpha=arr[:,:,3];upper,lower,seam=ns['points'][i-1];full=lambda pts:[(x+dst[0],y+dst[1]) for x,y in pts];shape=Image.new('L',(512,512));ImageDraw.Draw(shape).polygon(full(upper+lower[::-1]),fill=255);line=Image.new('L',(512,512));ImageDraw.Draw(line).line(full(seam),fill=255,width=5);lum=arr[:,:,:3].astype(float)@np.array([.299,.587,.114]);opening=np.where((np.array(line)>0)&(lum<115),alpha,0).astype('uint8');essential=np.maximum(np.where(np.array(shape)>0,alpha,0).astype('uint8'),opening);accept(Image.fromarray(opening),f'masques/{k}_opening.png');accept(Image.fromarray(essential),f'masques/{k}_essential.png');arr[:,:,3][essential>0]=255;accept(Image.fromarray(arr),f'calques/{k}.png');break
# Nose horizontal resizing around original bbox, compare exact hashes.
for i in [1,3]:
 k=f'N{i:02}';im=Image.open(io.BytesIO(z.read(f'noses/{k}.png'))).convert('RGBA');b=im.getbbox();d=anchors[k]['alpha_bbox_512_exclusive'];c=im.crop(b)
 for filt in [Image.Resampling.LANCZOS,Image.Resampling.BICUBIC,Image.Resampling.BILINEAR]:
  v=c.resize((d[2]-d[0],d[3]-d[1]),filt);p=Image.new('RGBA',(512,512));p.paste(v,(d[0],d[1]));
  if accept(p,f'calques/{k}.png'):break
# Eye transitions: test exact reproducible alpha fades, preserving RGB.
for i in range(1,6):
 k=f'E{i:02}';im=Image.open(io.BytesIO(z.read(f'eyes/{k}.png'))).convert('RGBA');arr=np.array(im);b=im.getbbox();x0,y0,x1,y1=b;crop=arr[y0:y1,x0:x1].copy();al=crop[:,:,3].astype(float)/255
 ok=False
 for threshold in [0,.05,.08,.1,.12,.15,.18,.2,.22,.25,.28,.3,.35,.4,.5]:
  dist=distance_transform_edt(np.pad(al>threshold,1))[1:-1,1:-1]
  for radius in [1,1.5,2,2.5,3,3.5,4,4.5,5,6,7,8]:
   f=np.clip(dist/radius,0,1)
   for fade in [f,f*f*(3-2*f)]:
    for rounder in [np.floor,np.rint]:
     v=arr.copy();v[y0:y1,x0:x1,3]=rounder(crop[:,:,3]*fade).astype('uint8');
     if Image.fromarray(v).getbbox()!=tuple(anchors[k]['alpha_bbox_512_exclusive']):continue
     if accept(Image.fromarray(v),f'calques/{k}.png'):ok=True;break
    if ok:break
   if ok:break
  if ok:break
# Recheck all recovered resources, preserve reference and sources.
for k,h in a['verified_hair_and_masks'].items():assert sha((out/k).read_bytes())==h
for k,h in verified.items():assert sha((out/'facial'/k).read_bytes())==h
for n in ['elf_male_candidates.zip','elf_ELF04_refine.py','elf_ELF06B.py','elf_recovery_stage3.py']:
 shutil.copy2(r/n,out/'reference'/n)
a['verified_facial']=verified;a['missing_facial']={k:h for k,h in expected.items() if k not in verified};a['stage3']={'new_exact':found,'candidate_hash_checks':attempts,'note':'No approximate replacements accepted. Missing historical extraction/correction code for lots 1 and 2.'};(out/'recovery_report.json').write_text(json.dumps(a,indent=2));
with zipfile.ZipFile(r/'elf_recovery_stage3.zip','w',zipfile.ZIP_DEFLATED) as zz:
 for p in out.rglob('*'):
  if p.is_file():zz.write(p,p.relative_to(out))
print('RESULT',len(verified),len(a['missing_facial']),attempts,found)
