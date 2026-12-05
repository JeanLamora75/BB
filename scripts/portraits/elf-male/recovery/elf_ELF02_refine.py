from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, hashlib,json
r=Path('/mnt/data'); out=r/'elf_ELF02_refined';out.mkdir(exist_ok=True);(out/'masks').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
files={p.stem:p for f in ['elf_mouth_revision/calques','elf_lot3_revision/calques'] for p in (r/f).glob('*.png')};bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png';base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
tracked=list(files.values())+[bp];before={str(p.relative_to(r)):sha(p) for p in tracked}
# Manually selected interior iris polygons, on 4x nearest-neighbour eye crops.
# Coordinates are relative to each 148/152 x 104 tile. The upper central pupil is deliberately excluded.
P=[
[[(54,48),(60,48),(60,60),(68,69),(79,69),(87,61),(91,48),(96,49),(94,66),(85,75),(72,77),(61,70),(55,60)],[(53,48),(60,48),(60,60),(68,69),(79,69),(87,60),(90,47),(97,48),(96,62),(86,74),(73,77),(61,70),(55,60)]],
[[(54,53),(60,53),(64,63),(77,66),(87,60),(90,53),(94,54),(90,65),(80,70),(67,69),(57,63)],[(51,52),(57,52),(61,62),(74,66),(85,60),(88,52),(94,52),(90,64),(78,70),(65,69),(55,62)]],
[[(59,45),(65,45),(68,56),(81,60),(91,54),(94,47),(99,48),(95,59),(85,65),(73,64),(63,58)],[(55,44),(61,44),(64,55),(77,60),(87,55),(90,45),(96,46),(92,59),(82,64),(69,64),(59,57)]],
[[(57,44),(63,44),(68,53),(80,56),(90,50),(94,45),(98,46),(94,57),(83,61),(71,60),(61,54)],[(54,45),(60,45),(65,53),(76,56),(85,51),(89,45),(94,46),(90,56),(79,61),(68,60),(58,54)]],
[[(57,51),(64,51),(67,60),(81,63),(90,56),(94,52),(98,54),(94,64),(82,69),(70,68),(61,61)],[(56,49),(62,49),(66,59),(78,62),(88,56),(91,49),(97,50),(93,61),(82,67),(70,66),(60,59)]],
[[(59,23),(65,24),(65,35),(72,42),(84,42),(92,34),(93,22),(99,23),(99,36),(90,48),(78,51),(66,45),(59,34)],[(55,24),(61,24),(62,35),(70,43),(82,43),(90,35),(91,23),(98,23),(97,37),(88,48),(76,51),(64,45),(56,35)]],
[[(62,25),(68,26),(69,36),(77,40),(87,39),(94,29),(99,28),(96,42),(86,48),(75,47),(65,40)],[(49,26),(56,26),(59,36),(69,40),(81,39),(88,28),(94,27),(91,41),(80,47),(67,47),(55,40)]],
[[(62,25),(68,27),(71,36),(82,40),(91,35),(95,30),(99,32),(94,42),(83,46),(72,45),(64,38)],[(52,28),(58,27),(62,36),(73,40),(83,35),(88,26),(94,26),(91,38),(81,45),(69,46),(58,40)]],
[[(58,24),(64,24),(68,36),(80,42),(92,36),(96,28),(101,29),(97,42),(85,49),(73,48),(62,40)],[(50,26),(56,26),(60,36),(72,42),(83,35),(88,24),(94,24),(91,40),(80,48),(68,48),(56,40)]],
[[(64,29),(70,29),(73,40),(85,45),(96,39),(99,30),(104,31),(100,43),(89,51),(76,50),(67,43)],[(54,29),(60,29),(63,40),(75,45),(86,39),(90,28),(96,28),(92,43),(81,51),(68,50),(58,43)]],
[[(63,52),(69,52),(74,60),(85,61),(94,55),(97,51),(101,52),(96,64),(85,68),(74,66),(66,60)],[(55,52),(61,52),(65,60),(76,62),(86,56),(89,51),(94,52),(90,64),(79,68),(67,66),(58,60)]],
[[(64,45),(70,46),(74,55),(85,58),(94,53),(98,51),(102,53),(95,62),(84,65),(73,62),(67,55)],[(53,49),(59,47),(64,55),(75,58),(85,51),(90,45),(95,46),(91,56),(80,64),(68,64),(58,58)]],
[[(66,49),(72,50),(76,59),(86,62),(94,56),(99,55),(100,59),(93,65),(83,68),(73,64)],[(55,49),(61,48),(65,57),(76,61),(85,55),(89,48),(94,48),(90,59),(80,66),(69,66),(60,60)]],
[[(62,56),(68,56),(72,65),(84,68),(94,62),(98,55),(103,56),(99,68),(88,74),(75,74),(65,67)],[(57,41),(63,41),(66,52),(78,57),(89,50),(93,40),(99,41),(96,54),(85,63),(72,63),(61,55)]]]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
board=Image.new('RGB',(1040,14*105+32),'#eeeae6');d=ImageDraw.Draw(board)
for x,s in [(65,'Original'),(310,'Masque affiné'),(555,'Vert'),(800,'Violet')]:d.text((x,5),s,font=font,fill='#222')
audit=[]
for i,polys in enumerate(P,1):
 k=f'E{i:02}'; p=files[k]; eye=Image.open(p).convert('RGBA'); arr=np.array(eye); rgb=arr[:,:,:3].astype(float); lum=rgb@np.array([.299,.587,.114]);a=np.zeros((512,512),np.uint8)
 for j,poly in enumerate(polys):
  x0=207 if j==0 else 267; w=37 if j==0 else 38
  m=Image.new('L',(w*4,104));ImageDraw.Draw(m).polygon(poly,fill=255)
  # Only native pixels completely within the manually marked region; no halo from interpolation.
  v=np.asarray(m).reshape(26,4,w,4).min(axis=(1,3));a[198:224,x0:x0+w]=v
 # Additional conservative exclusion of dark ink/pupils, bright highlights and pale sclera.
 a=np.where((lum>=65)&(lum<=(220 if i==13 else 185))&(arr[:,:,3]>=245),a,0).astype(np.uint8)
 # Keep alpha moderate for natural color transitions.
 a=np.minimum(a,arr[:,:,3]);mp=out/'masks'/f'{k}_iris.png';Image.fromarray(a).save(mp)
 assert np.any(a[:,207:244]) and np.any(a[:,267:305]),k
 orig=Image.alpha_composite(base,eye);y=32+(i-1)*105;d.text((8,y+30),k,font=font,fill='#222')
 def show(im,x):board.paste(im.crop((195,190,317,235)).convert('RGB').resize((244,90),Image.Resampling.NEAREST),(x,y))
 show(orig,65);w=a[:,:,None]/255;ov=np.array(orig);ov[:,:,:3]=np.uint8(np.clip(ov[:,:,:3]*(1-w*.7)+np.array([255,0,160])*w*.7,0,255));show(Image.fromarray(ov),310)
 for x,delta in [(555,[-35,50,-25]),(800,[45,-25,55])]:
  t=arr.copy();t[:,:,:3]=np.uint8(np.clip(rgb+w*np.array(delta),0,255));assert np.array_equal(t[a==0],arr[a==0]);assert np.array_equal(t[:,:,3],arr[:,:,3]);show(Image.alpha_composite(base,Image.fromarray(t)),x)
 audit.append(dict(asset=k,asset_sha256=sha(p),mask_sha256=sha(mp),pixels=int(np.count_nonzero(a)),outside_mask_unchanged=True,alpha_unchanged=True,visual_review_required=True))
assert before=={str(p.relative_to(r)):sha(p) for p in tracked};board.save(r/'elf_ELF02_iris_affines.png');(out/'audit.json').write_text(json.dumps(dict(status='exploratory_visual_review_required',source_files_unchanged=before,masks=audit),indent=2));print([(x['asset'],x['pixels']) for x in audit])
