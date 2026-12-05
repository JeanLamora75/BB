from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, hashlib,json
r=Path('/mnt/data'); out=r/'elf_ELF04_refined';out.mkdir(exist_ok=True)
for folder in ['masks_essential','masks_opening']: (out/folder).mkdir(exist_ok=True)
# Hand-traced local landmarks in the native alpha bounding box: upper lip, lower lip, closed seam.
points=[
([(9,14),(20,9),(30,7),(36,9),(42,7),(53,10),(63,14)],[(9,14),(20,19),(30,23),(38,24),(48,22),(57,18),(63,14)],[(9,14),(21,13),(30,12),(37,14),(44,12),(53,13),(63,14)]),
([(9,14),(19,9),(29,5),(36,8),(43,5),(52,8),(63,14)],[(9,14),(20,21),(28,25),(37,26),(46,24),(55,20),(63,14)],[(9,14),(21,13),(29,12),(36,14),(44,12),(53,13),(63,14)]),
([(9,13),(20,8),(30,6),(36,8),(43,6),(54,10),(63,13)],[(9,13),(20,18),(30,21),(37,22),(48,21),(56,17),(63,13)],[(9,13),(21,12),(30,11),(37,13),(44,11),(54,12),(63,13)]),
([(9,15),(23,11),(34,7),(41,9),(48,7),(61,11),(74,15)],[(9,15),(23,19),(34,23),(42,24),(53,23),(65,19),(74,15)],[(9,15),(23,14),(34,12),(42,14),(50,12),(62,14),(74,15)]),
([(7,13),(20,8),(29,6),(36,8),(44,6),(55,9),(67,13)],[(7,13),(20,20),(30,23),(37,24),(47,22),(58,18),(67,13)],[(7,13),(20,12),(29,11),(36,13),(44,11),(55,12),(67,13)]),
([(9,15),(22,10),(34,7),(41,9),(49,7),(62,11),(74,15)],[(9,15),(23,20),(34,23),(42,24),(53,23),(65,19),(74,15)],[(9,15),(22,13),(34,11),(42,13),(50,11),(62,13),(74,15)]),
([(12,17),(24,12),(36,8),(46,11),(53,9),(64,12),(76,17)],[(12,17),(25,20),(37,22),(46,23),(55,22),(66,20),(76,17)],[(12,17),(25,14),(36,11),(46,13),(54,11),(65,14),(76,17)]),
([(14,15),(25,9),(36,6),(46,9),(54,7),(65,10),(77,15)],[(14,15),(25,18),(36,19),(46,20),(56,19),(66,18),(77,15)],[(14,15),(25,10),(36,8),(46,10),(55,8),(66,11),(77,15)]),
([(7,15),(20,11),(32,9),(43,9),(55,6),(65,5),(77,1)],[(7,15),(20,19),(32,21),(42,21),(53,17),(65,11),(77,1)],[(7,15),(19,15),(31,12),(42,12),(54,8),(65,6),(77,1)])]
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19)
board=Image.new('RGB',(1160,9*136+48),'#eeeae6');d=ImageDraw.Draw(board)
for x,s in [(75,'Original'),(345,'Essentiel'),(615,'Ligne buccale'),(885,'Superposition')]:d.text((x,12),s,font=font,fill='#222')
records=[]
for i,(upper,lower,seam) in enumerate(points,1):
 k=f'B{i:02}';p=r/('elf_mouth_revision' if i<=6 else 'elf_lot3_revision')/'calques'/f'{k}.png'; before=sha(p);im=Image.open(p).convert('RGBA');box=im.getbbox(); a=np.array(im); alpha=a[:,:,3]; x0,y0,x1,y1=box
 def full(pts):return [(x+x0,y+y0) for x,y in pts]
 shape=Image.new('L',(512,512));ImageDraw.Draw(shape).polygon(full(upper+lower[::-1]),fill=255)
 line=Image.new('L',(512,512));ImageDraw.Draw(line).line(full(seam),fill=255,width=5)
 # Select dark ink near the manually traced seam; no lower-lip shadow.
 lum=a[:,:,:3].astype(float)@np.array([.299,.587,.114]); opening=np.where((np.array(line)>0)&(lum<115),alpha,0).astype('uint8')
 essential=np.maximum(np.where(np.array(shape)>0,alpha,0).astype('uint8'),opening)
 assert np.all(opening<=essential) and np.all(essential<=alpha) and opening.any() and sha(p)==before
 for folder,name,m in [('masks_essential','essential',essential),('masks_opening','opening',opening)]:Image.fromarray(m).save(out/folder/f'{k}_{name}.png')
 def show(x, overlays):
  t=a.copy();
  for m,col in overlays:
   w=m[:,:,None]/255*.8;t[:,:,:3]=np.round(t[:,:,:3]*(1-w)+np.array(col)*w).astype('uint8')
  assert np.array_equal(t[:,:,3],alpha)
  if overlays: assert np.array_equal(t[np.maximum.reduce([m for m,c in overlays])==0],a[np.maximum.reduce([m for m,c in overlays])==0])
  crop=Image.fromarray(t).crop((207,258,303,307)); bg=Image.new('RGBA',crop.size,'white');bg.alpha_composite(crop);board.paste(bg.convert('RGB').resize((240,122),Image.Resampling.NEAREST),(x,48+(i-1)*136))
 d.text((8,90+(i-1)*136),k,font=font,fill='#222');show(55,[]);show(325,[(essential,[255,0,145])]);show(595,[(opening,[0,175,255])]);show(865,[(essential,[255,0,145]),(opening,[0,175,255])]);records.append({'id':k,'source_sha256':before,'essential_pixels':int(np.count_nonzero(essential)),'seam_pixels':int(np.count_nonzero(opening)),'essential_opaque_pixels':int(np.count_nonzero(essential==255)),'mask_sha256':{f:sha(out/f/f'{k}_{n}.png') for f,n in [('masks_essential','essential'),('masks_opening','opening')]}})
board.save(r/'elf_ELF04_affine.png');(out/'audit.json').write_text(json.dumps({'status':'local_candidate_pending_review','opening_semantics':'closed seam proxy, not actual oral cavity','records':records},indent=2));print(records)
