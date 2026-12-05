from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,zipfile,io,json,hashlib
r=Path('/mnt/data'); out=r/'elf_eye_replay_candidate';out.mkdir(exist_ok=True)
base=Image.open(r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png').convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
ref=Image.open(r/'elf_ELF02_iris_affines.png').convert('RGB'); z=zipfile.ZipFile(r/'elf_male_candidates.zip'); expected=json.loads((r/'elf_recovery_stage4_report.json').read_text())['remaining']; masks=zipfile.ZipFile(r/'BB-elf-male-recovery-stage4.zip'); records=[]
board=Image.new('RGB',(960,5*130+38),'#eeeeee');d=ImageDraw.Draw(board);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
for x,t in [(65,'Historique validé'),(365,'Reconstruction Pillow'),(665,'Source initiale')]:d.text((x,8),t,fill='black',font=font)
for i in range(1,6):
 k=f'E{i:02}'; orig=Image.open(io.BytesIO(z.read(f'eyes/{k}.png'))).convert('RGBA'); a=np.array(orig); crop=(195,190,317,235); x0,y0,x1,y1=crop; target=np.asarray(ref.crop((65,32+(i-1)*105,309,122+(i-1)*105)))[::2,::2]; b=base.crop(crop); src=a[y0:y1,x0:x1].copy(); initial=src[:,:,3].copy(); best=initial.copy(); besterr=np.full(initial.shape,1e9); bestdist=np.full(initial.shape,999)
 # Match exact historical composited RGB via actual Pillow blending, choosing alpha nearest initial on ties.
 for alpha in range(256):
  t=src.copy();t[:,:,3]=alpha; pix=np.asarray(Image.alpha_composite(b,Image.fromarray(t)))[:,:,:3]; err=np.abs(pix.astype(int)-target.astype(int)).sum(2); dist=np.abs(initial.astype(int)-alpha); valid=alpha<=initial; pick=valid&((err<besterr)|((err==besterr)&(dist<bestdist)));best[pick]=alpha;besterr[pick]=err[pick];bestdist[pick]=dist[pick]
 mask=np.asarray(Image.open(io.BytesIO(masks.read(f'assets/portraits/species/elf/male/masks/eyes/{k}-iris.png')))); best[mask[y0:y1,x0:x1]>0]=initial[mask[y0:y1,x0:x1]>0]; a[y0:y1,x0:x1,3]=best; im=Image.fromarray(a); p=out/f'{k}-layer.png';im.save(p); sha=hashlib.sha256(p.read_bytes()).hexdigest(); actual=np.asarray(Image.alpha_composite(base,im).crop(crop))[:,:,:3]; diff=np.abs(actual.astype(int)-target.astype(int)); rec={'id':k,'sha256':sha,'expected':expected[f'calques/{k}.png'],'exact':sha==expected[f'calques/{k}.png'],'different_render_pixels':int(np.count_nonzero(np.any(diff,axis=2))),'max_channel_difference':int(diff.max()),'alpha_changed':int(np.count_nonzero(best!=initial)),'iris_preserved':bool(np.array_equal(a[:,:,3][mask>0],np.asarray(orig)[:,:,3][mask>0]))};records.append(rec); print(rec)
 y=38+(i-1)*130;d.text((10,y+35),k,fill='black',font=font)
 for x,v in [(65,Image.fromarray(target)),(365,Image.fromarray(actual)),(665,Image.alpha_composite(base,orig).crop(crop).convert('RGB'))]:board.paste(v.resize((244,90),Image.Resampling.NEAREST),(x,y))
board.save(r/'elf_eye_replay_comparatif.png');(out/'audit.json').write_text(json.dumps(records,indent=2));
