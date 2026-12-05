from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,zipfile
r=Path('/mnt/data'); out=r/'elf_eye_replay_06_10';out.mkdir(exist_ok=True)
base=Image.open(r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png').convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
ref=Image.open(r/'elf_ELF02_iris_affines.png').convert('RGB'); expected=json.loads((r/'elf_recovery_stage4_report.json').read_text())['remaining']; ns={};s=(r/'elf_ELF02_refine.py').read_text();exec(s[s.index('P='):s.index('font=')],ns)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);board=Image.new('RGB',(800,5*130+38),'#eeeeee');d=ImageDraw.Draw(board);d.text((55,8),'Historique',font=font,fill='black');d.text((315,8),'Pillow reconstruit',font=font,fill='black');d.text((565,8),'Masque iris candidat',font=font,fill='black')
portraits=Image.new('RGB',(1280,280),'#eeeae6');pd=ImageDraw.Draw(portraits); records=[];crop=(195,190,317,235); b=np.asarray(base.crop(crop))[:,:,:3]; root=r/'elf_recovery_stage3'; sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for i in range(6,11):
 k=f'E{i:02}'; target=np.asarray(ref.crop((65,32+(i-1)*105,309,122+(i-1)*105)))[::2,::2]; changed=np.any(target!=b,axis=2); a=np.zeros((512,512,4),np.uint8); patch=a[190:235,195:317];patch[:,:,:3]=np.where(changed[:,:,None],target,0);patch[:,:,3]=changed*255
 # Preserve only differences in the reference crop; opacity is reconstructed, not original.
 layer=Image.fromarray(a); p=out/f'{k}-layer.png';layer.save(p); actual=np.asarray(Image.alpha_composite(base,layer).crop(crop))[:,:,:3];diff=np.any(actual!=target,axis=2)
 m=np.zeros((512,512),np.uint8); lum=a[:,:,:3].astype(float)@np.array([.299,.587,.114]);
 for j,poly in enumerate(ns['P'][i-1]):
  x=207 if j==0 else 267;w=37 if j==0 else 38;t=Image.new('L',(w*4,104));ImageDraw.Draw(t).polygon(poly,fill=255);m[198:224,x:x+w]=np.asarray(t).reshape(26,4,w,4).min(axis=(1,3))
 m=np.where((lum>=65)&(lum<=185)&(a[:,:,3]>=245),m,0).astype(np.uint8);mp=out/f'{k}-iris.png';Image.fromarray(m).save(mp)
 rec={'id':k,'layer_sha256':sha(p),'historical_layer_sha256':expected.get(f'calques/{k}.png'),'mask_sha256':sha(mp),'historical_mask_sha256':expected.get(f'masques/{k}_iris.png'),'render_diff_pixels':int(diff.sum()),'support_pixels':int(changed.sum()),'mask_pixels':int(np.count_nonzero(m)),'status':'candidate_reconstructed_from_composite'};records.append(rec)
 y=38+(i-6)*130;d.text((8,y+30),k,font=font,fill='black');overlay=actual.copy();mask=m[190:235,195:317]>0;overlay[mask]=(255,0,160)
 for x,v in [(55,target),(315,actual),(565,overlay)]:board.paste(Image.fromarray(v).resize((244,90),Image.Resampling.NEAREST),(x,y))
 im=base.copy()
 for name in ['N02','B02']:im=Image.alpha_composite(im,Image.open(root/'facial/calques'/f'{name}.png').convert('RGBA'))
 im=Image.alpha_composite(im,layer);im=Image.alpha_composite(im,Image.open(root/'facial/calques/S03.png').convert('RGBA'));im=Image.alpha_composite(im,Image.open(root/'coiffures/calques/H02.png').convert('RGBA'));portraits.paste(im.resize((256,256),Image.Resampling.LANCZOS),(256*(i-6),24),im.resize((256,256)).getchannel('A'));pd.text((256*(i-6)+8,3),k,font=font,fill='black')
board.save(r/'elf_E06_E10_comparatif.png');portraits.save(r/'elf_E06_E10_assemblages.png');(out/'audit.json').write_text(json.dumps({'source_sha256':sha(r/'elf_ELF02_iris_affines.png'),'base_sha256':sha(r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png'),'limitations':'opaque changed pixels from flattened reference; original alpha not recoverable; mask provisional; only crop render verified','records':records},indent=2));print(json.dumps(records,indent=2))
with zipfile.ZipFile(r/'BB-elf-male-E06-E10-candidats.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in out.glob('*.png'):z.write(p,f'assets/portraits/species/elf/male/{"parts" if "layer" in p.name else "masks"}/eyes/candidates/recovery-v2/{p.name}')
 z.write(out/'audit.json','_bmad-output/test-artifacts/portraits/elf-male/recovery/E06-E10-audit.json');z.write(__file__,'scripts/portraits/elf-male/recovery/elf_eye_replay_06_10.py');z.write(r/'elf_E06_E10_comparatif.png','_bmad-output/test-artifacts/portraits/elf-male/recovery/E06-E10-comparatif.png');z.write(r/'elf_E06_E10_assemblages.png','_bmad-output/test-artifacts/portraits/elf-male/recovery/E06-E10-assemblages.png')
with zipfile.ZipFile(r/'BB-elf-male-E06-E10-candidats.zip') as z:assert z.testzip() is None
