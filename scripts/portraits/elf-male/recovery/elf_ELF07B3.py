from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib
r=Path('/mnt/data'); o=r/'elf_ELF07B3'; (o/'masks').mkdir(parents=True,exist_ok=True)
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
a=json.loads((r/'elf_ELF07B2/anchors.json').read_text()); bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png'; assert sha(bp)==a['template']['sha256']; base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
records=[]; targets={'blond':(215,174,104),'auburn':(158,65,41),'argent':(188,190,199)}
for j,(k,v) in enumerate(a['assets'].items()):
 p=r/v['source']; assert sha(p)==v['sha256']; im=Image.open(p); assert im.mode=='RGBA' and im.size==(512,512); ar=np.array(im); alpha=ar[:,:,3]; rgb=ar[:,:,:3].astype(float); lum=rgb@np.array([.299,.587,.114]);
 # Full hair support candidate. Semantic exclusion of ornaments is deferred explicitly.
 mask=alpha.copy(); mp=o/'masks'/f'{k}_recolor.png'; Image.fromarray(mask).save(mp); assert np.any(mask) and np.all(mask<=alpha)
 orig=Image.alpha_composite(base,im); renders=[orig]; overlay=np.array(orig); w=mask[:,:,None]/255.; overlay[:,:,:3]=np.round(overlay[:,:,:3]*(1-w*.6)+np.array([255,0,145])*w*.6).astype('uint8'); renders.append(Image.fromarray(overlay)); checks=[]
 # Quantile normalization allows both dark and light sources to use the same test palette; preserve contrast and ink.
 l=lum[alpha>=128]; lo,hi=np.percentile(l,[5,95]); t=np.clip((lum-lo)/max(hi-lo,1),0,1); t=np.where(lum<20,0,t); t=t[:,:,None]
 for name,col in targets.items():
  c=np.array(col); mapped=np.where(t<.65, (t/.65)*c, c+(255-c)*((t-.65)/.35)); result=ar.copy(); result[:,:,:3]=np.round(rgb*(1-w)+mapped*w).clip(0,255).astype('uint8'); assert np.array_equal(result[:,:,3],alpha) and np.array_equal(result[mask==0],ar[mask==0]); render=Image.alpha_composite(base,Image.fromarray(result)); assert np.array_equal(np.array(render)[mask==0],np.array(orig)[mask==0]); renders.append(render); checks.append(name)
 if j%5==0: board=Image.new('RGB',(1260,5*290+36),'#e9e5e1'); d=ImageDraw.Draw(board); [d.text((55+i*240,8),s,font=font,fill='black') for i,s in enumerate(['Original','Masque rose','Blond','Auburn','Argenté'])]
 y=36+j%5*290; d.text((8,y+12),k,font=font,fill='black')
 for i,img in enumerate(renders): board.paste(img.crop((90,0,422,440)).convert('RGB').resize((210,278),Image.Resampling.LANCZOS),(55+i*240,y))
 if j%5==4: board.save(r/f'elf_ELF07B3_planche_{j//5+1}.png')
 assert sha(p)==v['sha256']; records.append({'id':k,'source':v['source'],'source_sha256':sha(p),'mask_sha256':sha(mp),'pixels':int(np.count_nonzero(mask)),'tests':checks,'outside_mask_unchanged':True,'alpha_unchanged':True,'ornament_exclusion':'pending_ELF07B4'})
assert sha(bp)==a['template']['sha256']; (o/'audit.json').write_text(json.dumps({'status':'candidate_pending_ornament_protection_and_visual_review','tests':60,'assets':records,'template_sha256':sha(bp)},indent=2)); print(len(records),sum(len(x['tests']) for x in records))
