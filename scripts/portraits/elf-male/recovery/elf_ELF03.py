from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, hashlib,json
r=Path('/mnt/data'); out=r/'elf_ELF03';out.mkdir(exist_ok=True);(out/'masks').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
files={p.stem:p for f in ['elf_mouth_revision/calques','elf_lot3_revision/calques'] for p in (r/f).glob('*.png')};assert len(files)==47
brows={f'S{i:02}':(r/'elf_qualification_step01/calques'/f'S{i:02}.png' if i<=5 else files[f'S{i:02}']) for i in range(1,15)}
bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
tracked=set(files.values())|set(brows.values())|{bp}|set((r/'elf_ELF02_refined/masks').glob('*.png'));before={str(p.relative_to(r)):sha(p) for p in sorted(tracked)}
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
board=Image.new('RGB',(1080,14*114+40),'#eeeae6');d=ImageDraw.Draw(board)
for x,s in [(65,'Original'),(320,'Masque rose'),(575,'Blond'),(830,'Auburn')]:d.text((x,10),s,font=font,fill='#222')
records=[]
for i,(k,p) in enumerate(brows.items(),1):
 im=Image.open(p).convert('RGBA');assert im.size==(512,512);a=np.array(im);rgb=a[:,:,:3].astype(float);alpha=a[:,:,3];lum=rgb@np.array([.299,.587,.114]);chroma=rgb.max(2)-rgb.min(2)
 # Alpha is the support of the isolated hair; exclude faint fringe and near-white neutral residuals. Preserve dark ink and highlights with luminance weighting.
 support=(alpha>=20)&~((lum>205)&(chroma<18));mask=np.where(support,alpha,0).astype(np.uint8)
 mp=out/'masks'/f'{k}_recolor.png';Image.fromarray(mask).save(mp);assert np.all(mask<=alpha) and np.any(mask[:,:256]) and np.any(mask[:,256:])
 eye=Image.open(files[f'E{i:02}']).convert('RGBA');bg=Image.alpha_composite(base,eye);orig=Image.alpha_composite(bg,im);y=40+(i-1)*114;d.text((8,y+40),k+('*' if i<=5 else ''),font=font,fill='#222')
 def show(image,x):board.paste(image.crop((193,174,319,231)).convert('RGB').resize((252,114),Image.Resampling.NEAREST),(x,y))
 show(orig,65);w=mask[:,:,None]/255;ov=np.array(orig);ov[:,:,:3]=np.uint8(np.round(ov[:,:,:3]*(1-w*.7)+np.array([255,0,160])*w*.7));show(Image.fromarray(ov),320)
 for x,target in [(575,[205,165,95]),(830,[145,55,35])]:
  # Local luminance-based color remapping; preserve ink at zero luminance, retain highlights.
  l=lum[:,:,None];target=np.array(target);mapped=np.where(l<=128,l/128*target,target+(255-target)*(l-128)/127);t=a.copy();t[:,:,:3]=np.uint8(np.clip(np.round(rgb*(1-w)+mapped*w),0,255));assert np.array_equal(t[mask==0],a[mask==0]);assert np.array_equal(t[:,:,3],alpha);render=Image.alpha_composite(bg,Image.fromarray(t));assert np.array_equal(np.array(render)[mask==0],np.array(orig)[mask==0]);show(render,x)
 records.append({'id':k,'source':str(p.relative_to(r)),'source_sha256':sha(p),'mask_sha256':sha(mp),'pixels':int(np.count_nonzero(mask)),'support_pixels':int(np.count_nonzero(alpha)),'outside_mask_unchanged':True,'alpha_unchanged':True,'candidate_ELF01':i<=5})
assert before=={str(p.relative_to(r)):sha(p) for p in sorted(tracked)}
board.save(r/'elf_ELF03_controle.png');(out/'audit.json').write_text(json.dumps({'status':'exploratory_pending_visual_review','source_files_unchanged':before,'masks':records,'recolor_tests':28,'method':'local luminance mapping, not official V2 engine'},indent=2));print([(x['id'],x['pixels'],x['support_pixels']) for x in records])
