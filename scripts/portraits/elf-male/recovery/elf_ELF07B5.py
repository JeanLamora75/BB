from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,json,hashlib
r=Path('/mnt/data');o=r/'elf_ELF07B5';o.mkdir(exist_ok=True);(o/'renders').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
reg=json.loads((r/'elf_ELF07B2/anchors.json').read_text());bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';assert sha(bp)==reg['template']['sha256'];base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
# Hand-traced outlines in 512 space, from enlarged original. Image-left/right.
polys=[[(155,186),(157,185),(165,190),(174,195),(185,201),(190,205),(194,211),(197,220),(199,230),(200,240),(201,250),(201,256),(196,258),(190,255),(185,249),(178,240),(174,235),(170,228),(167,219),(164,209),(160,199)],[(355,186),(353,185),(345,190),(335,195),(325,201),(320,205),(316,211),(313,220),(311,230),(310,240),(309,250),(309,256),(314,258),(320,255),(325,249),(332,240),(336,235),(340,228),(343,219),(346,209),(350,199)]]
m=Image.new('L',(512,512));d=ImageDraw.Draw(m)
for p in polys:d.polygon(p,fill=255)
# Include the black outline and its immediately adjacent antialiasing pixels.
m=m.filter(ImageFilter.MaxFilter(3));m.save(o/'ear_protection.png');mask=np.array(m)>0
b=np.array(base); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
board=Image.new('RGB',(1000,20*148),'#eeeae6');draw=ImageDraw.Draw(board);records=[];tracked={bp:sha(bp)}
for j,(k,v) in enumerate(reg['assets'].items()):
 p=r/v['source'];assert sha(p)==v['sha256'];tracked[p]=sha(p);h=Image.open(p).convert('RGBA');a=np.array(h);old=Image.alpha_composite(base,h); before=np.array(old);a[:,:,3][mask]=0;new=Image.alpha_composite(base,Image.fromarray(a));after=np.array(new);changed=np.any(before!=after,axis=2);assert not np.any(changed&~mask);assert np.array_equal(after[mask],b[mask]);new.save(o/'renders'/f'{k}.png'); n=int(np.count_nonzero(changed));records.append({'id':k,'source_sha256':sha(p),'ear_pixels_changed_before':n,'ear_pixels_changed_after':int(np.count_nonzero(np.any(after!=b,axis=2)&mask)),'outside_protection_unchanged':True})
 y=j*148;draw.text((8,y+5),f'{k}  |  {n} px restaurés',font=font,fill='#222')
 for col,img in enumerate([old,new]):
  crop=img.crop((145,178,365,265)).convert('RGB').resize((440,174),Image.Resampling.NEAREST);crop=crop.resize((330,130));board.paste(crop,(140+col*400,y+18));draw.text((140+col*400,y+1),'Avant' if col==0 else 'Protection',font=font,fill='#222')
assert all(sha(p)==s for p,s in tracked.items());board.save(o/'comparatif.png');(o/'audit.json').write_text(json.dumps({'status':'local_candidate_pending_visual_review','method':'manual ear outline polygons, 1px dilation, runtime alpha clipping, no source modification','records':records,'sources_unchanged':len(tracked),'limitations':'full ear visibility policy; manual boundary not semantic ground truth; base without facial layers; no official engine'},indent=2));print([(x['id'],x['ear_pixels_changed_before']) for x in records]);print('total',sum(x['ear_pixels_changed_before'] for x in records))
