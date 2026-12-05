from pathlib import Path
import json, hashlib, math, csv
import numpy as np
from PIL import Image, ImageDraw, ImageFont
r=Path('/mnt/data'); out=r/'elf_ELF07';out.mkdir(exist_ok=True)
reg=json.loads((r/'elf_ELF06B/anchors.json').read_text()); assets=reg['assets']; sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
paths={k:r/v['source'] for k,v in assets.items()}; basepath=r/reg['template']['path']; tracked={str(p):sha(p) for p in [*paths.values(),basepath]}; assert all(sha(paths[k])==v['sha256'] for k,v in assets.items());assert sha(basepath)==reg['template']['sha256']
ims={k:Image.open(p).convert('RGBA') for k,p in paths.items()};base=Image.open(basepath).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
refs={v['eye']:v['rigid_reference'] for v in reg['paired_brow_offsets']}; ids=lambda p,n:[f'{p}{i:02}' for i in range(1,n+1)]
E,S,N,B=ids('E',14),ids('S',14),ids('N',10),ids('B',9)
alpha=lambda im:np.asarray(im.getchannel('A')); crop=(185,170,325,310); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
def compose(*layers):
 im=base.copy()
 for l in layers: im=Image.alpha_composite(im,l)
 return im
# Rigid map source pivot to destination pivot, preserve source expressive brow angle relative to its native eye axis.
def adapt(e,s):
 if e[1:]==s[1:]:return ims[s],0,0
 src=refs['E'+s[1:]]; dst=refs[e]; a=np.asarray(ims[s]); result=Image.new('RGBA',(512,512)); maxshift=0;maxangle=0
 for side in ['image_left','image_right']:
  q=src[side]; t=dst[side]; p=np.array(q['pivot_512']); dest=np.array(t['pivot_512']); angle=((t['eye_axis_degrees']-q['eye_axis_degrees']+180)%360)-180; theta=math.radians(angle); c=math.cos(theta);sn=math.sin(theta); inv=np.array([[c,sn],[-sn,c]]); offset=p-inv@dest
  half=a.copy();half[:,256 if side=='image_left' else 0:512 if side=='image_left' else 256,3]=0
  im=Image.fromarray(half).transform((512,512),Image.Transform.AFFINE,(*inv[0],offset[0],*inv[1],offset[1]),resample=Image.Resampling.BICUBIC)
  result=Image.alpha_composite(result,im);maxshift=max(maxshift,float(np.linalg.norm(dest-p)));maxangle=max(maxangle,abs(angle))
 return result,maxshift,maxangle
# Note alpha overlap is a screening metric, not anatomical failure. Iris mask overlap separately.
def overlap(a,b):return int(np.count_nonzero((a>=128)&(b>=128)))
def board(items,cols,filename):
 w,h=154,164; im=Image.new('RGB',(cols*w,math.ceil(len(items)/cols)*h),'#eeeae6');d=ImageDraw.Draw(im)
 for i,(label,pic) in enumerate(items):
  x=i%cols*w;y=i//cols*h;im.paste(pic.crop(crop).convert('RGB'),(x+7,y+3));d.text((x+7,y+145),label,font=font,fill='#222')
 im.save(out/filename)
rows=[]; adapted={}; panels=[]
for e in E:
 for s in S:
  im,shift,angle=adapt(e,s);adapted[e,s]=im; a=alpha(im); ea=alpha(ims[e]); iris=np.asarray(Image.open(r/'elf_ELF02_refined/masks'/f'{e}_iris.png').convert('L')); ov=overlap(a,ea); ir=int(np.count_nonzero((a>0)&(iris>0)));rows.append([e,s,round(shift,3),round(angle,3),ov,ir]);panels.append((e+' '+s,compose(ims[e],im)))
board(panels,14,'yeux_sourcils.png');
with (out/'yeux_sourcils.csv').open('w') as f:w=csv.writer(f);w.writerow(['eye','brow','max_pivot_shift_px','max_rotation_deg','overlap_alpha128','iris_overlap_nonzero']);w.writerows(rows)
# pairwise nasal intersections, essential mask intersects nose separately
nb=[];en=[];pan=[]
for n in N:
 for b in B:
  m=np.asarray(Image.open(r/'elf_ELF04_refined/masks_essential'/f'{b}_essential.png').convert('L')); nb.append([n,b,overlap(alpha(ims[n]),alpha(ims[b])),int(np.count_nonzero((alpha(ims[n])>=128)&(m>0)))]);pan.append((n+' '+b,compose(ims['E06'],ims['S06'],ims[n],ims[b])))
board(pan,9,'nez_bouches.png')
for e in E:
 for n in N:en.append([e,n,overlap(alpha(ims[e]),alpha(ims[n]))])
for name,header,data in [('nez_bouches',['nose','mouth','overlap_alpha128','nose_overlap_essential'],nb),('yeux_nez',['eye','nose','overlap_alpha128'],en)]:
 with (out/(name+'.csv')).open('w') as f:w=csv.writer(f);w.writerow(header);w.writerows(data)
# Full 1260 native 512 compositions, verify unchanged pixels outside union of alpha, retain hashes and review contact sheets cropped from actual renders.
basea=np.asarray(base); full=[]; sample=[]
for e in E:
 s='S'+e[1:]; panels=[]
 for n in N:
  for b in B:
   layers=[ims[e],ims[s],ims[n],ims[b]]; render=compose(*layers); union=np.logical_or.reduce([alpha(x)>0 for x in layers]); arr=np.asarray(render); assert np.array_equal(arr[~union],basea[~union]); full.append([e,s,n,b,hashlib.sha256(arr.tobytes()).hexdigest()]);panels.append((n+' '+b,render.crop(crop)))
   if n=='N01' and b=='B01':sample.append((e+' '+s,render))
 # panels already cropped
 im=Image.new('RGB',(9*154,10*164),'#eeeae6');d=ImageDraw.Draw(im)
 for i,(label,pic) in enumerate(panels):
  x=i%9*154;y=i//9*164;im.paste(pic.convert('RGB'),(x+7,y+3));d.text((x+7,y+145),label,font=font,fill='#222')
 im.save(out/f'{e}_90.png')
board(sample,7,'reference_14.png')
with (out/'visages_1260.csv').open('w') as f:w=csv.writer(f);w.writerow(['eye','brow','nose','mouth','raw_rgba_sha256']);w.writerows(full)
assert tracked=={p:sha(Path(p)) for p in tracked}
audit={'status':'local_exploratory_not_official_V2','sources_unchanged':tracked,'eye_brow_pairs':len(rows),'eye_brow_alpha128_overlap_pairs':sum(x[4]>0 for x in rows),'eye_brow_iris_overlap_pairs':sum(x[5]>0 for x in rows),'max_shift_px':max(x[2] for x in rows),'max_rotation_deg':max(x[3] for x in rows),'nose_mouth_pairs':len(nb),'nose_mouth_overlap_pairs':sum(x[2]>0 for x in nb),'nose_essential_overlap_pairs':sum(x[3]>0 for x in nb),'eye_nose_pairs':len(en),'eye_nose_overlap_pairs':sum(x[2]>0 for x in en),'full_paired_renders':len(full),'outside_support_preserved':len(full),'unique_renders':len(set(x[-1] for x in full)),'full_interchangeable_not_run':17640,'limitations':['Alpha overlap is diagnostic only; not a semantic eyelid mask.','Rigid adaptation uses approximate registered pivots, independent halves split at x=256; no official engine.','Visual review pending; no facial hair or hairstyles.']}
(out/'audit.json').write_text(json.dumps(audit,indent=2));print({k:v for k,v in audit.items() if k!='sources_unchanged'})
