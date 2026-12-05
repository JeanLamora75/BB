from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,json,hashlib,csv
r=Path('/mnt/data');o=r/'elf_ELF07B6';o.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
reg=json.loads((r/'elf_ELF07B2/anchors.json').read_text()); bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';assert sha(bp)==reg['template']['sha256'];base=np.array(Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS))
faces=sorted((r/'elf_lot3_revision').glob('E*.png')); assert len(faces)==12
hp={k:r/v['source'] for k,v in reg['assets'].items()};assert all(sha(p)==reg['assets'][k]['sha256'] for k,p in hp.items());mp=r/'elf_ELF07B5/ear_protection.png';tracked={p:sha(p) for p in [bp,mp,*faces,*hp.values()]}
# Recreate original undilated polygons from audited B5 script, no source changes.
import ast
src=ast.parse((r/'elf_ELF07B5.py').read_text());polys=next(ast.literal_eval(n.value) for n in src.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='polys' for t in n.targets));m=Image.new('L',(512,512));d=ImageDraw.Draw(m)
for p in polys:d.polygon(p,fill=255)
m.save(o/'ear_candidate.png');ear=np.array(m)>0;old=np.array(Image.open(mp).convert('L'))>0
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);rows=[];boards=[]
for j,fp in enumerate(faces):
 f=Image.open(fp).convert('RGBA');fa=np.array(f);delta=np.any(fa!=base,axis=2);assert not np.any(delta[:175]);board=Image.new('RGB',(5*230,4*290),'#eeeae6');draw=ImageDraw.Draw(board)
 for i,(k,p) in enumerate(hp.items()):
  a=np.array(Image.open(p).convert('RGBA'));a[:,:,3][ear]=0;h=Image.fromarray(a);im=Image.alpha_composite(f,h);ar=np.array(im);changed=np.any(ar!=fa,axis=2);assert not np.any(changed&(a[:,:,3]==0));assert not np.any(changed&ear)
  prev=np.array(Image.open(p).convert('RGBA'));prev[:,:,3][old]=0;oldrender=np.array(Image.alpha_composite(f,Image.fromarray(prev)));n=int(np.count_nonzero(changed&delta));strong=int(np.count_nonzero(changed&delta&(a[:,:,3]>=128)));edge=int(np.count_nonzero(np.any(ar!=oldrender,axis=2)));rows.append([k,fp.stem,n,strong,edge,hashlib.sha256(ar.tobytes()).hexdigest()]);x=i%5*230;y=i//5*290;board.paste(im.crop((90,0,422,390)).convert('RGB').resize((224,263),Image.Resampling.LANCZOS),(x+3,y+22));draw.text((x+4,y+3),f'{k} | {n} px visage',font=font,fill='#222')
 board.save(o/f'visage_{j+1:02}.png')
assert all(sha(p)==s for p,s in tracked.items());
with (o/'tests.csv').open('w') as f:w=csv.writer(f);w.writerow(['hair','historical_face','changed_face_delta_pixels','changed_face_delta_alpha128','changed_vs_dilated_ear_mask','render_sha256']);w.writerows(rows)
audit={'renders':len(rows),'unique':len(set(x[-1] for x in rows)),'face_overlap_pairs':sum(x[2]>0 for x in rows),'strong_overlap_pairs':sum(x[3]>0 for x in rows),'ear_policy_differences':sum(x[4]>0 for x in rows),'per_hair':{k:{'overlap_pairs':sum(x[0]==k and x[2]>0 for x in rows),'max_pixels':max(x[2] for x in rows if x[0]==k)} for k in hp},'sources_unchanged':len(tracked),'limitations':'Historical flattened faces; face delta is proxy not semantic mask; undilated ear candidate not certified; no V2 engine.'};(o/'audit.json').write_text(json.dumps(audit,indent=2));print(audit)
