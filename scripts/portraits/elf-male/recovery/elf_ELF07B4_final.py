from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib
r=Path('/mnt/data');o=r/'elf_ELF07B4_final';(o/'recolor').mkdir(parents=True,exist_ok=True);(o/'protection').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
a=json.loads((r/'elf_ELF07B2/anchors.json').read_text());bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';assert sha(bp)==a['template']['sha256'];base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
# conservative hand-annotated regions, relative to each alpha bounding box (native pixels)
regions=json.loads((r/'elf_ELF07B4_polygons.json').read_text())
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
records=[]; targets={'Blond':(215,174,104),'Auburn':(158,65,41),'Argenté':(188,190,199)}
for j,(k,v) in enumerate(a['assets'].items()):
 p=r/v['source'];assert sha(p)==v['sha256'];im=Image.open(p).convert('RGBA'); ar=np.array(im);alpha=ar[:,:,3];rgb=ar[:,:,:3].astype(float);lum=rgb@np.array([.299,.587,.114]); x,y,_,_=im.getbbox();roi=Image.new('L',(512,512));d=ImageDraw.Draw(roi)
 for poly in regions.get(k,[]):d.polygon([(x+xx,y+yy) for xx,yy in poly],fill=255)
 protect=np.where(np.array(roi)>0,alpha,0).astype('uint8');mask=np.where(protect>0,0,alpha).astype('uint8');assert np.all(mask<=alpha) and not np.any((mask>0)&(protect>0));assert np.array_equal(np.maximum(mask,protect),alpha)
 for folder,arr in [('recolor',mask),('protection',protect)]:Image.fromarray(arr).save(o/folder/f'{k}.png')
 orig=Image.alpha_composite(base,im);renders=[orig];overlay=np.array(orig);w=protect[:,:,None]/255.;overlay[:,:,:3]=np.round(overlay[:,:,:3]*(1-w*.8)+np.array([0,240,255])*w*.8).astype('uint8');renders.append(Image.fromarray(overlay));w=mask[:,:,None]/255.;l=lum[alpha>=128];lo,hi=np.percentile(l,[5,95]);t=np.clip((lum-lo)/max(hi-lo,1),0,1);t=np.where(lum<20,0,t)[:,:,None];checks=[]
 for name,col in targets.items():
  c=np.array(col);old=np.where(t<.65,t/.65*c,c+(255-c)*((t-.65)/.35)); # compressed tonal range, with dark ink preserved
  soft=c+(old-c)*.72; mapped=np.where(lum[:,:,None]<35,old,soft); result=ar.copy();result[:,:,:3]=np.round(rgb*(1-w)+mapped*w).clip(0,255).astype('uint8');assert np.array_equal(result[:,:,3],alpha) and np.array_equal(result[mask==0],ar[mask==0]) and np.array_equal(result[protect>0],ar[protect>0]);render=Image.alpha_composite(base,Image.fromarray(result));assert np.array_equal(np.array(render)[mask==0],np.array(orig)[mask==0]);renders.append(render);checks.append(name)
 if j%5==0:board=Image.new('RGB',(1260,5*290+36),'#e9e5e1');d=ImageDraw.Draw(board);[d.text((55+i*240,8),s,font=font,fill='black') for i,s in enumerate(['Original','Protection cyan','Blond','Auburn','Argenté'])]
 yy=36+j%5*290;d.text((8,yy+12),k,font=font,fill='black')
 for i,img in enumerate(renders):board.paste(img.crop((90,0,422,440)).convert('RGB').resize((210,278),Image.Resampling.LANCZOS),(55+i*240,yy))
 if j%5==4:board.save(r/f'elf_ELF07B4_final_planche_{j//5+1}.png')
 assert sha(p)==v['sha256'];records.append({'id':k,'source_sha256':sha(p),'protected_pixels':int(np.count_nonzero(protect)),'recolor_pixels':int(np.count_nonzero(mask)),'tests':checks,'protection_sha256':sha(o/'protection'/f'{k}.png'),'recolor_sha256':sha(o/'recolor'/f'{k}.png')})
assert sha(bp)==a['template']['sha256'];(o/'audit.json').write_text(json.dumps({'status':'exploratory_pending_semantic_review','method':'manual polygon annotations clipped to source alpha; semantic coverage pending review; contrast compression 28% except dark ink','assets':records,'tests':60},indent=2));print([(x['id'],x['protected_pixels']) for x in records])
