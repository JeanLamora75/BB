from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np, json, hashlib, zipfile, shutil
from collections import deque
r=Path('/mnt/data'); dst=r/'elf_recovery_stage2'; dst.mkdir(exist_ok=True)
old=r/'elf_recovery_consolidated'; audit=json.loads((old/'audit.json').read_text()); expected={**audit['verified'],**audit['missing']}; sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
verified={}; rejected=[]
def accept(p,key):
 h=sha(p)
 if h!=expected[key]: rejected.append({'file':key,'actual':h,'expected':expected[key]}); return False
 q=dst/'facial'/key;q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,q);verified[key]=h;return True
for k in audit['verified']:assert accept(old/k,k)
work=dst/'attempts';work.mkdir(exist_ok=True)
# Re-extract candidate eyebrows with the original code and source boxes; try the initial eye alpha mask and no occlusion. Accept only exact hashes.
meta=json.loads((r/'elf_qualification_step01/audit.json').read_text());srcp=r/'étude_d_expressions_d_elfes_masculins.png';assert sha(srcp)==meta['source_sha256'];src=Image.open(srcp).convert('RGB'); z=zipfile.ZipFile(r/'elf_male_candidates.zip')
import io
for i,rec in enumerate(meta['candidates'],1):
 k=rec['id'];canvas=Image.new('RGBA',(512,512));
 for j,box in enumerate(rec['source_boxes_832']):
  c=src.crop(tuple(round(v*src.width/832) for v in box));rgb=np.array(c).astype(float);lum=rgb@np.array([.299,.587,.114]);a=np.clip((157-lum)/56,0,1);a[a<.12]=0;a[:1,:]=0;a[-1:,:]=0;a[:,:1]=0;a[:,-1:]=0;c=c.convert('RGBA');c.putalpha(Image.fromarray(np.uint8(a*255)));c=c.crop(c.getbbox());w=47 if i!=5 else 45;c=c.resize((w,max(1,round(c.height*w/c.width))),Image.Resampling.LANCZOS);x=(232 if j==0 else 280)-w//2;y=199-c.height//2;canvas.paste(c,(x,y))
 arr=np.array(canvas);eye=np.array(Image.open(io.BytesIO(z.read(f'eyes/E{i:02}.png'))).convert('RGBA'));variants=[arr.copy(),arr.copy()];variants[1][:,:,3][eye[:,:,3]==255]=0
 for j,v in enumerate(variants):
  p=work/f'{k}_candidate{j}.png';Image.fromarray(v).save(p)
  if accept(p,f'calques/{k}.png'):break
# Replay the exact final eyebrow-mask algorithm shown in the previous conversation, for available definitive calques.
def connected_components(mask):
 h,w=mask.shape;seen=np.zeros_like(mask,dtype=bool);comps=[];dirs=[(1,0),(-1,0),(0,1),(0,-1)];ys,xs=np.nonzero(mask)
 for y,x in zip(ys,xs):
  if seen[y,x]:continue
  q=deque([(y,x)]);seen[y,x]=True;pix=[]
  while q:
   cy,cx=q.popleft();pix.append((cy,cx))
   for dy,dx in dirs:
    ny,nx=cy+dy,cx+dx
    if 0<=ny<h and 0<=nx<w and mask[ny,nx] and not seen[ny,nx]:seen[ny,nx]=True;q.append((ny,nx))
  comps.append(np.array(pix))
 return comps
for idx in range(1,15):
 k=f'S{idx:02}';p=dst/'facial/calques'/f'{k}.png'
 if not p.exists():continue
 a=np.array(Image.open(p).convert('RGBA'));alpha=a[:,:,3];rgb=a[:,:,:3].astype(np.float32);lum=rgb@np.array([.299,.587,.114],dtype=np.float32);chroma=rgb.max(2)-rgb.min(2);support=alpha>=10
 if k=='S10':rough=support&(((lum<245)&(chroma>14))|(alpha>170))
 elif k in {'S05','S11'}:rough=support&(((lum<200)&(chroma>16))|((lum<220)&(chroma>36)))
 else:rough=support&(((lum<180)&(chroma>15))|((lum<210)&(chroma>34))|(lum<120))
 comps=connected_components(rough);keep=np.zeros_like(rough)
 if comps:
  comps=sorted(comps,key=lambda c:len(c),reverse=True);largest=comps[:8];y_main=np.concatenate([c[:,0] for c in largest[:2]]) if len(largest)>=2 else largest[0][:,0];y_med=np.median(y_main);y_hi=np.quantile(y_main,.85)
  for comp in largest:
   area=len(comp);cy=float(comp[:,0].mean());cx=float(comp[:,1].mean())
   if area<4:continue
   if idx<=5 and (cy>y_hi+2 or (cy>y_med+1 and area<35)):continue
   if k=='S04' and abs(cx-256)<28 and cy>y_med and area<120:continue
   keep[comp[:,0],comp[:,1]]=True
 grown=keep.copy()
 for dy,dx in [(1,0),(-1,0),(0,1),(0,-1)]:
  shifted=np.zeros_like(keep);ys=slice(max(0,dy),keep.shape[0]+min(0,dy));yd=slice(max(0,-dy),keep.shape[0]-max(0,dy));xs=slice(max(0,dx),keep.shape[1]+min(0,dx));xd=slice(max(0,-dx),keep.shape[1]-max(0,dx));shifted[yd,xd]=keep[ys,xs];grown|=shifted
 final=grown&support&~((lum>238)&(chroma<9))
 if k=='S04':
  ys,xs=np.nonzero(final)
  if len(ys):
   ymin,ymax,xmin,xmax=ys.min(),ys.max(),xs.min(),xs.max();cx=(xmin+xmax)//2;final[ymin+8:ymax+1,cx-18:cx+19]=False
 mask=np.where(final,alpha,0).astype(np.uint8);q=work/f'{k}_recolor.png';Image.fromarray(mask).save(q);accept(q,f'masques/{k}_recolor.png')
# Preserve hair and corresponding masks against existing audits.
hairreg=json.loads((r/'elf_ELF07B2/anchors.json').read_text());hm=json.loads((r/'elf_ELF07B4_final/audit.json').read_text());hair_verified={};hair_missing={}
for k,v in hairreg['assets'].items():
 p=r/v['source'];h=sha(p);name=f'coiffures/calques/{k}.png';assert h==v['sha256'];q=dst/name;q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,q);hair_verified[name]=h
for rec in hm['assets']:
 for typ in ['protection','recolor']:
  k=rec['id'];p=r/'elf_ELF07B4_final'/typ/f'{k}.png';name=f'coiffures/{typ}/{k}.png';h=sha(p);assert h==rec[f'{typ}_sha256'];q=dst/name;q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,q);hair_verified[name]=h
base=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';assert sha(base)==hairreg['template']['sha256'];q=dst/'gabarit'/base.name;q.parent.mkdir(exist_ok=True);shutil.copy2(base,q)
# Preserve original audits, parameters and code, including provisional ear mask, separately from confirmed production files.
meta_dir=dst/'reference';meta_dir.mkdir(exist_ok=True)
refs=['elf_ELF06C_audit.json','elf_ELF06D_audit.json','elf_ELF05_resolved/anchors.json','elf_ELF07D/policies.json','elf_ELF07B2/anchors.json','elf_ELF07B4_final/audit.json','elf_ELF07B4_polygons.json','elf_ELF07B5/ear_protection.png','elf_ELF07B6/ear_candidate.png','elf_recovery_consolidated/audit.json']
for f in refs:
 p=r/f
 if p.exists():q=meta_dir/f;q.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,q)
missing={k:v for k,v in expected.items() if k not in verified};result={'verified_facial':verified,'missing_facial':missing,'verified_hair_and_masks':hair_verified,'template_sha256':sha(base),'attempts_not_matching':rejected,'limitations':['Hair mask semantic qualification pending; ear protection candidates not final','Missing facial resources not replaced; no official V2 execution','Archive is recovery snapshot, not official GitHub layout']};(dst/'recovery_report.json').write_text(json.dumps(result,indent=2));
with zipfile.ZipFile(r/'elf_recovery_stage2.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in dst.rglob('*'):
  if p.is_file() and work not in p.parents:z.write(p,p.relative_to(dst))
 z.write(Path(__file__),'reference/elf_recovery_continue.py')
print('Facial',len(verified),'new',set(verified)-set(audit['verified']),'missing',len(missing),'hair',len(hair_verified),'rejected',[(x['file'],x['actual'][:8]) for x in rejected]);print('archive',r/'elf_recovery_stage2.zip')
