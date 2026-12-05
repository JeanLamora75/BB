from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np, hashlib,json,shutil
r=Path('/mnt/data'); out=r/'elf_qualification_step01';out.mkdir(exist_ok=True);(out/'calques').mkdir(exist_ok=True);(out/'masks').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';srcp=r/'étude_d_expressions_d_elfes_masculins.png';src=Image.open(srcp).convert('RGB');base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
old={p.stem:p for folder in ['elf_mouth_revision/calques','elf_lot3_revision/calques'] for p in (r/folder).glob('*.png')};assert len(old)==47
before={k:sha(p) for k,p in old.items()}; basehash=sha(bp)
# Manually selected tight regions around the actual illustrated brows, in a 832 px reference view.
regions=[[(95,78,138,94),(153,78,197,94)],[(364,78,409,94),(425,78,470,94)],[(365,355,410,374),(424,355,469,374)],[(635,81,684,98),(690,81,740,98)],[(637,356,681,372),(696,356,741,372)]]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
board=Image.new('RGB',(600,5*290),'#eeeae6');draw=ImageDraw.Draw(board)
records=[]
for i,rs in enumerate(regions,1):
 k=f'S{i:02}'; canvas=Image.new('RGBA',(512,512));eye=Image.open(old[f'E{i:02}']).convert('RGBA');
 # Brow extraction from source only; color darkness isolates ink and hair, not surrounding skin.
 for j,box in enumerate(rs):
  c=src.crop(tuple(round(v*src.width/832) for v in box));rgb=np.array(c).astype(float);lum=rgb@np.array([.299,.587,.114]);a=np.clip((157-lum)/56,0,1);a[a<.12]=0
  a[:1,:]=0;a[-1:,:]=0;a[:,:1]=0;a[:,-1:]=0
  c=c.convert('RGBA');c.putalpha(Image.fromarray(np.uint8(a*255)));c=c.crop(c.getbbox());w=47 if i!=5 else 45;c=c.resize((w,max(1,round(c.height*w/c.width))),Image.Resampling.LANCZOS)
  x=(232 if j==0 else 280)-w//2;y=199-c.height//2
  canvas.paste(c,(x,y))
 # protect eye's opaque pixels
 arr=np.array(canvas);arr[:,:,3][np.asarray(eye.getchannel('A'))==255]=0;canvas=Image.fromarray(arr);p=out/'calques'/f'{k}.png';canvas.save(p);canvas.getchannel('A').save(out/'masks'/f'{k}_alpha.png')
 ids=[f'E{i:02}',k,'N01','B01'];
 for col,brow in enumerate([Image.open(old[k]).convert('RGBA'),canvas]):
  im=base.copy();support=np.zeros((512,512),bool)
  for layer in [eye,brow,Image.open(old['N01']).convert('RGBA'),Image.open(old['B01']).convert('RGBA')]:
   im=Image.alpha_composite(im,layer);support|=np.asarray(layer.getchannel('A'))>0
  assert np.array_equal(np.asarray(im)[~support],np.asarray(base)[~support]);im.save(out/f'{k}_{"avant" if col==0 else "apres"}.png');board.paste(im.crop((166,118,346,298)).convert('RGB').resize((270,270),Image.Resampling.LANCZOS),(col*300,i*290-290));draw.text((col*300+8,i*290-20),f'{k} - '+('Avant' if col==0 else 'Candidat'),font=font,fill='#222')
 records.append({'id':k,'source_boxes_832':rs,'sha256':sha(p),'alpha_bbox':canvas.getbbox()})
assert before=={k:sha(p) for k,p in old.items()} and sha(bp)==basehash
board.save(r/'elf_S01_S05_comparatif.png');(out/'audit.json').write_text(json.dumps({'base_sha256':basehash,'source_sha256':sha(srcp),'original_assets_unchanged':before,'candidates':records,'outside_alpha_unchanged':True},indent=2));print('47 original files preserved; 5 candidates, 10 renders')
