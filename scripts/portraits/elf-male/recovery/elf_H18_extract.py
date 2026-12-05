from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np, cv2, hashlib,json
r=Path('/mnt/data'); out=r/'elf_H18_final';out.mkdir(exist_ok=True)
src=r/'portrait_d_elfe_aux_cheveux_rouges_hérissés.png'; facep=r/'elf_lot3_revision/E12_S12_N10_B08.png'; basep=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png'; h22=r/'elf_hair_lot2_revision3/H22.png'; old=r/'elf_hair_lot2_revision3/H18.png'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
tracked={str(p):sha(p) for p in [src,facep,basep,h22,old]}; a=np.array(Image.open(src).convert('RGB')); R,G,B=a.astype(float).transpose(2,0,1); yy,xx=np.indices(R.shape)
# Select only the red hair above the ears; exclude eyebrows, face and nape.
region=Image.new('L',a.shape[:2][::-1]);ImageDraw.Draw(region).polygon([(365,65),(900,65),(900,408),(775,493),(766,405),(753,365),(739,342),(714,332),(700,410),(658,450),(650,425),(680,373),(681,340),(625,365),(580,345),(530,330),(500,332),(490,365),(477,405),(476,494),(450,450),(365,410)],fill=255)
# red pigment, including dark outlines; close small holes and retain main connected hair silhouette
sel=(np.asarray(region)>0)&(R>G*1.35)&(B>G*.78)&(R-G>12)
mask=cv2.morphologyEx(sel.astype('uint8'),cv2.MORPH_CLOSE,np.ones((3,3),np.uint8)); n,lab,stats,_=cv2.connectedComponentsWithStats(mask,8); k=1+np.argmax(stats[1:,4]); mask=(lab==k).astype('uint8'); contours,_=cv2.findContours(mask,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE); cv2.drawContours(mask,contours,-1,1,-1)
# recover one-pixel dark ink edge only in the permitted region
mask=cv2.dilate(mask,np.ones((3,3),np.uint8))*(np.asarray(region)>0); rgba=np.dstack([a,mask*255]).astype('uint8'); im=Image.fromarray(rgba); box=im.getbbox(); crop=im.crop(box); scale=.455; crop=crop.resize((round(crop.width*scale),round(crop.height*scale)),Image.Resampling.LANCZOS); hair=Image.new('RGBA',(512,512)); hair.paste(crop,(round(256+(box[0]-625)*scale),round(151+(box[1]-360)*scale)))
# protect original ear silhouettes with local polygon masks, same coordinates as earlier review
protect=Image.new('L',(512,512)); d=ImageDraw.Draw(protect)
for pts in [[(155,186),(158,186),(188,205),(193,215),(198,235),(200,251),(201,258),(194,259),(188,254),(183,246),(177,239),(173,230),(169,216),(164,205)],[(355,186),(352,186),(322,205),(317,215),(312,235),(310,251),(309,258),(316,259),(322,254),(327,246),(333,239),(337,230),(341,216),(346,205)]]: d.polygon(pts,fill=255)
h=np.array(hair);h[:,:,3][np.asarray(protect)>0]=0;hair=Image.fromarray(h); face=Image.open(facep).convert('RGBA'); final=Image.alpha_composite(face,hair); assert np.array_equal(np.asarray(final)[h[:,:,3]==0],np.asarray(face)[h[:,:,3]==0]);assert tracked=={p:sha(Path(p)) for p in tracked}; hair.save(out/'H18_hair.png');final.save(out/'H18.png');board=Image.new('RGB',(1536,544),'#dedad7');d=ImageDraw.Draw(board)
for i,(p,label) in enumerate([(old,'H18 avant'),(out/'H18.png','H18 nouveau'),(h22,'H22 a valider')]):board.paste(Image.open(p).convert('RGB'),(i*512,0));d.text((i*512+15,518),label,fill='black')
board.save(r/'elf_H18_H22_review.png'); (out/'audit.json').write_text(json.dumps({'sources':tracked,'hair_sha256':sha(out/'H18_hair.png'),'render_sha256':sha(out/'H18.png'),'outside_alpha_unchanged':True,'limitations':'historical face, provisional ear protection, manual extraction region'},indent=2));print(box)
