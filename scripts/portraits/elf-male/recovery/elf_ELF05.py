from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, hashlib,json
r=Path('/mnt/data'); out=r/'elf_ELF05';out.mkdir(exist_ok=True)
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
f={p.stem:p for d in ['elf_mouth_revision/calques','elf_lot3_revision/calques','elf_qualification_step01/calques'] for p in (r/d).glob('*.png')};assert len(f)==47
bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png'; original=Image.open(bp); W,H=original.size
base=original.convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
tracked=set(f.values())|{bp}|set((r/'elf_ELF02_refined/masks').glob('*.png'))|set((r/'elf_ELF03_refined/masks').glob('*.png'))|set((r/'elf_ELF04_refined').glob('masks*/*.png'))
before={str(p.relative_to(r)):sha(p) for p in sorted(tracked)}
def point(x,y):return {'px512':[round(x,3),round(y,3)],'normalized_pixel_center':[round((x+.5)/512,9),round((y+.5)/512,9)],'original_pixel_center':[round((x+.5)*W/512-.5,3),round((y+.5)*H/512-.5,3)]}
def center(a):
 y,x=np.nonzero(a);assert len(x);w=a[y,x].astype(float);return float(np.average(x,weights=w)),float(np.average(y,weights=w))
def halves(a):
 l=a.copy();l[:,256:]=0;rr=a.copy();rr[:,:256]=0;return l,rr
def ends(a):
 y,x=np.nonzero(a);return (float(x.min()),float(np.mean(y[x==x.min()]))),(float(x.max()),float(np.mean(y[x==x.max()])))
records={}; pairs=[]
for k,p in sorted(f.items()):
 im=Image.open(p);assert im.mode=='RGBA' and im.size==(512,512);a=np.array(im)[:,:,3];box=im.getbbox(); rec={'source':str(p.relative_to(r)),'sha256':sha(p),'alpha_bbox_512_exclusive':box,'placement_512':[0,0],'anchors':{},'status':'geometric_candidate_not_semantically_qualified'}
 if k[0] in 'ES':
  mp=r/('elf_ELF02_refined/masks' if k[0]=='E' else 'elf_ELF03_refined/masks')/(k+('_iris.png' if k[0]=='E' else '_recolor.png'));m=np.array(Image.open(mp));assert m.shape==a.shape and np.all(m<=a);rec['mask_sha256']=sha(mp)
  for side,h in zip(['image_left','image_right'],halves(m)):
   c=center(h); rec['anchors'][side+'_mask_center']=point(*c)
   if k[0]=='S':
    p1,p2=ends(h);rec['anchors'][side+'_span_left']=point(*p1);rec['anchors'][side+'_span_right']=point(*p2)
 elif k[0]=='B':
  mp=r/'elf_ELF04_refined/masks_opening'/f'{k}_opening.png';m=np.array(Image.open(mp));assert m.shape==a.shape and np.all(m<=a);rec['mask_sha256']=sha(mp);rec['anchors']['closed_seam_center']=point(*center(m));p1,p2=ends(m);rec['anchors']['seam_left_extreme']=point(*p1);rec['anchors']['seam_right_extreme']=point(*p2)
 else:
  rec['anchors']['support_center']=point(*center(a));rec['anchors']['bridge_proxy']=point((box[0]+box[2]-1)/2,box[1]+.15*(box[3]-box[1]));rec['anchors']['base_proxy']=point((box[0]+box[2]-1)/2,box[1]+.85*(box[3]-box[1]));rec['note']='Bounding-box proxies, not anatomical tip/nostril annotations.'
 records[k]=rec
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
board=Image.new('RGB',(1000,7*198+45),'#f0ece8');d=ImageDraw.Draw(board);d.text((12,10),'ELF-05 | Reperes geometriques sur les calques existants',font=font,fill='#222')
for i in range(1,15):
 e,s,n,b=f'E{i:02}',f'S{i:02}',f'N{(i-1)%10+1:02}',f'B{(i-1)%9+1:02}'; im=base.copy();union=np.zeros((512,512),bool)
 for k in [e,n,b,s]:
  lay=Image.open(f[k]).convert('RGBA');union|=np.array(lay)[:,:,3]>0;im=Image.alpha_composite(im,lay)
 assert np.array_equal(np.array(im)[~union],np.array(base)[~union]); crop=(190,175,322,315);scale=1.2; tile=im.crop(crop).convert('RGB').resize((158,168),Image.Resampling.NEAREST); td=ImageDraw.Draw(tile)
 for k,col in [(e,'#00e7ff'),(s,'#ee36cb'),(n,'#46ff67'),(b,'#ffec35')]:
  for key,val in records[k]['anchors'].items():
   x,y=val['px512'];x=(x-crop[0])*scale;y=(y-crop[1])*scale;td.ellipse((x-2,y-2,x+2,y+2),fill=col,outline='black')
 x=10+((i-1)%2)*500;y=45+((i-1)//2)*198;board.paste(tile,(x,y));d.text((x+170,y+8),f'{e} / {s} / {n} / {b}',font=font,fill='#222')
 offsets={}
 for side in ['image_left','image_right']:
  ec=records[e]['anchors'][side+'_mask_center']['px512'];sc=records[s]['anchors'][side+'_mask_center']['px512'];offsets[side]=[round(sc[j]-ec[j],3) for j in (0,1)]
 pairs.append({'eye':e,'eyebrow':s,'observed_offset_512':offsets,'target_status':'provisional_observed_not_adaptive'})
 d.text((x+170,y+38),f'Gauche: {offsets["image_left"]}',font=font,fill='#333');d.text((x+170,y+62),f'Droite: {offsets["image_right"]}',font=font,fill='#333');d.text((x+170,y+92),'Cyan: iris | Rose: sourcils',font=font,fill='#333');d.text((x+170,y+116),'Vert: nez | Jaune: bouche',font=font,fill='#333')
assert before=={str(p.relative_to(r)):sha(p) for p in sorted(tracked)}
(out/'anchors.json').write_text(json.dumps({'status':'local_geometric_candidate','template':{'path':bp.name,'sha256':sha(bp),'original_size':[W,H],'composition_size':[512,512],'coordinate_convention':'pixel centers; image left/right'},'assets':records,'paired_brow_offsets':pairs,'limitations':['S01-S05 candidate ELF-01','iris and brow mask centroids are not anatomical pivots','mouth seam extrema are proxies for commissures','nose landmarks require manual semantic annotation','no official V2 schema validation or compatibility tests']},indent=2));(out/'audit.json').write_text(json.dumps({'assets':len(records),'paired_offsets':len(pairs),'local_compositions':14,'outside_alpha_unchanged':True,'tracked_files_unchanged':before},indent=2));board.save(r/'elf_ELF05_controle.png');print(len(records),len(tracked),len(pairs))
