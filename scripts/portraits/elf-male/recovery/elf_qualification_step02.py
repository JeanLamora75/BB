from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np, hashlib,json
r=Path('/mnt/data'); out=r/'elf_qualification_step02';out.mkdir(exist_ok=True);(out/'masks').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
files={p.stem:p for folder in ['elf_mouth_revision/calques','elf_lot3_revision/calques','elf_qualification_step01/calques'] for p in (r/folder).glob('*.png')}; tracked=list((r/'elf_mouth_revision/calques').glob('*.png'))+list((r/'elf_lot3_revision/calques').glob('*.png'))+list((r/'elf_qualification_step01/calques').glob('*.png')); bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png'; tracked.append(bp); before={str(p.relative_to(r)):sha(p) for p in tracked};base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
# Hand-marked visible iris ellipses and upper/lower clipping limits in the 3x diagnostic crop (195,190,317,235). Coordinates relative to each tile.
# cx, cy, rx, ry, top, bottom
spec=[[(86,65,17,19,55,83),(280,65,18,19,55,83)],[(89,65,17,17,59,80),(270,66,17,17,59,80)],[(92,62,18,17,57,79),(280,62,17,17,56,79)],[(92,64,17,15,59,78),(277,64,17,15,58,79)],[(89,68,17,16,61,83),(278,68,17,16,61,82)],[(95,49,20,20,37,69),(273,49,20,20,37,69)],[(95,44,19,18,36,60),(268,44,19,18,36,61)],[(96,48,18,17,40,61),(273,48,18,17,40,61)],[(96,47,19,19,35,63),(267,47,19,19,35,63)],[(100,51,19,19,39,68),(273,51,19,19,39,68)],[(94,69,18,15,64,80),(272,69,18,15,64,80)],[(96,62,17,15,57,76),(266,62,17,15,57,76)],[(101,65,18,16,58,78),(266,65,18,16,58,78)],[(97,73,18,16,65,88),(275,61,19,19,51,79)]]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17); board=Image.new('RGB',(1120,14*105),'#eeeae6');d=ImageDraw.Draw(board);audit=[]
for i,rs in enumerate(spec,1):
 k=f'E{i:02}'; p=files[k]; eye=Image.open(p).convert('RGBA'); arr=np.array(eye); mask=Image.new('L',(366,135));
 for cx,cy,rx,ry,top,bottom in rs:
  m=Image.new('L',mask.size);ImageDraw.Draw(m).ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=255); a=np.array(m);a[:top]=0;a[bottom+1:]=0;mask=Image.fromarray(np.maximum(np.array(mask),a))
 full=Image.new('L',(512,512));full.paste(mask.resize((122,45),Image.Resampling.LANCZOS),(195,190)); a=np.array(full).astype(float); rgb=arr[:,:,:3].astype(float); lum=rgb@np.array([.299,.587,.114]); # protect dark pupil/ink and bright specular highlight, plus alpha support
 a*=np.clip((lum-35)/35,0,1)*np.clip((220-lum)/35,0,1);a=np.minimum(a,arr[:,:,3]);a=np.uint8(np.round(a)); mp=out/'masks'/f'{k}_iris.png';Image.fromarray(a).save(mp);assert a.max()>0 and np.all(a<=arr[:,:,3]);
 # exploratory tint: preserve luminance and apply chroma only inside mask
 orig=Image.alpha_composite(base,eye); d.text((8,i*105-100),k,font=font,fill='#222');
 def show(im,x):board.paste(im.crop((195,190,317,235)).convert('RGB').resize((244,90),Image.Resampling.NEAREST),(x,(i-1)*105+5))
 show(orig,65); overlay=np.array(orig).copy();w=a[:,:,None]/255;overlay[:,:,:3]=np.uint8(np.clip(overlay[:,:,:3]*(1-w*.65)+np.array([255,0,160])*w*.65,0,255));show(Image.fromarray(overlay),320)
 for x,delta in [(575,np.array([-25,35,-22])),(830,np.array([35,-15,45]))]:
  t=arr.copy();t[:,:,:3]=np.uint8(np.clip(rgb+w*delta,0,255));assert np.array_equal(t[a==0],arr[a==0]);assert np.array_equal(t[:,:,3],arr[:,:,3]);show(Image.alpha_composite(base,Image.fromarray(t)),x)
 audit.append({'asset':k,'asset_sha256':sha(p),'mask_sha256':sha(mp),'mask_pixels':int(np.count_nonzero(a)),'max_alpha':int(a.max()),'contained_in_asset_alpha':True,'outside_mask_unchanged':True,'status':'candidate_visual_review_required','coordinates_crop_3x':rs})
assert before=={str(p.relative_to(r)):sha(p) for p in tracked};board.save(r/'elf_ELF02_iris_controle.png');(out/'audit.json').write_text(json.dumps({'status':'exploratory_not_v2_qualified','source_files_unchanged':before,'masks':audit},indent=2));print('14 masks, 28 tint tests,',len(tracked),'source files unchanged')
