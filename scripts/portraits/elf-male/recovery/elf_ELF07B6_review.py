from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,zipfile,shutil,csv
r=Path('/mnt/data');o=r/'elf_ELF07B6_review';o.mkdir(exist_ok=True);(o/'restored').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
a=json.loads((r/'elf_ELF06D_audit.json').read_text());expected={x['sha256']:x['id'] for x in a['assets']}; hits={}
for p in r.rglob('*.png'):
 if o in p.parents:continue
 h=sha(p)
 if h in expected:
  k=expected[h];q=o/'restored'/f'{k}.png';shutil.copyfile(p,q);hits[k]=str(p.relative_to(r))
for p in r.rglob('*.zip'):
 with zipfile.ZipFile(p) as z:
  for n in z.namelist():
   if n.endswith('.png'):
    b=z.read(n);h=hashlib.sha256(b).hexdigest()
    if h in expected:
     k=expected[h];(o/'restored'/f'{k}.png').write_bytes(b);hits[k]=str(p.relative_to(r))+'::'+n
for k in hits: assert expected[sha(o/'restored'/f'{k}.png')]==k
reg=json.loads((r/'elf_ELF07B2/anchors.json').read_text());bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';assert sha(bp)==reg['template']['sha256'];base=np.array(Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS));ear=np.array(Image.open(r/'elf_ELF07B6/ear_candidate.png').convert('L'))>0
faces=sorted((r/'elf_lot3_revision').glob('E*.png'));assert len(faces)==12
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);rows=[]; tracked={bp:sha(bp),**{p:sha(p) for p in faces}}
# rectangles intentionally diagnostic only; not semantic feature masks
regions={'eye_left':(207,200,248,225),'eye_right':(265,200,306,225),'brows':(205,183,308,208),'nose':(237,218,276,268),'mouth':(218,265,295,301)}
for k in ['H04','H10','H17','H19','H22']:
 p=r/reg['assets'][k]['source'];assert sha(p)==reg['assets'][k]['sha256'];tracked[p]=sha(p);ha=np.array(Image.open(p).convert('RGBA'));ha[:,:,3][ear]=0;h=Image.fromarray(ha);board=Image.new('RGB',(4*270,3*230),'#eeeae6');d=ImageDraw.Draw(board)
 for i,fp in enumerate(faces):
  f=Image.open(fp).convert('RGBA');fa=np.array(f);im=Image.alpha_composite(f,h);ar=np.array(im);changed=np.any(ar!=fa,axis=2);delta=np.any(fa!=base,axis=2);mask=changed&delta;assert not np.any(changed&ear);counts={n:int(mask[y0:y1,x0:x1].sum()) for n,(x0,y0,x1,y1) in regions.items()};rows.append({'hair':k,'face':fp.stem,'overlap':int(mask.sum()),**counts});x=i%4*270;y=i//4*230;d.text((x+4,y+3),fp.stem,font=font,fill='#222');tile=im.crop((170,120,343,300)).convert('RGB').resize((192,200));board.paste(tile,(x+38,y+24))
 board.save(o/f'{k}.png')
assert all(sha(p)==v for p,v in tracked.items())
with (o/'tests.csv').open('w') as f:w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
missing=[x['id'] for x in a['assets'] if x['id'] not in hits];(o/'audit.json').write_text(json.dumps({'restored':hits,'missing':missing,'tests':len(rows),'source_hashes_unchanged':len(tracked),'regions':regions,'limitations':'Historical flattened faces, rectangular diagnostic regions only; no official engine.'},indent=2));print('restored',hits,'missing',len(missing));print({k:{n:max(v[n] for v in rows if v['hair']==k) for n in ['overlap',*regions]} for k in ['H04','H10','H17','H19','H22']})
