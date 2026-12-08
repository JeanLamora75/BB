from pathlib import Path
import shutil, json, zipfile, hashlib
import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
base=Path('/mnt/data/BB-P03-peinture-detourage-D01'); out=Path('/mnt/data/BB-P03-peinture-detourage-D02'); shutil.copytree(base,out,dirs_exist_ok=True)
proof=out/'_bmad-output/test-artifacts/teams/banners'; oldreport=json.loads((proof/'rapport-p03-d01.json').read_text());
for p in proof.iterdir(): p.unlink()
root=out/'assets/teams/banners/emblems'; oldroot=base/'assets/teams/banners/emblems'
changes={33:'Retrait du fond rouge entre les pointes et autour du casque.',39:'Affinage du halo rouge et restauration de l’œil peint.',40:'Raccord des bandes sombres du corps et des écailles.',44:'Suppression des petits résidus isolés de toile.',48:'Nettoyage périphérique et restauration locale des pigments sombres des tribunes.'}
results=[]; before=[];after=[]
for e in oldreport['results']:
 n=int(e['id'][1:]); p=root/e['id'].lower(); rgb=np.array(Image.open(p/'source.png').convert('RGB')); old=np.array(Image.open(p/'cutout.png').convert('RGBA')); a=old[:,:,3].copy(); h,w=a.shape
 r,g,b=rgb.astype(float).transpose(2,0,1)
 def poly(points):
  m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[np.array(points,np.int32)],255);return m
 def soften(m):return cv2.GaussianBlur(m,(3,3),.45)
 def remove(m):
  global a
  a=np.minimum(a,255-soften(m))
 def add(m):
  global a
  a=np.maximum(a,soften(m))
 def cleanup(minarea):
  global a
  k,l,stats,_=cv2.connectedComponentsWithStats((a>80).astype(np.uint8),8); good=np.zeros(k,np.uint8);good[1:]=np.where(stats[1:,4]>=minarea,255,0); mask=cv2.dilate(good[l],np.ones((3,3),np.uint8));a=np.minimum(a,mask)
 if n==33:
  # The red textile outside the actual helmet and its spikes must not be opaque.
  keep=poly([(0,137),(49,120),(57,104),(69,87),(46,40),(87,70),(105,61),(141,55),(161,7),(176,54),(205,60),(227,72),(270,44),(253,91),(261,108),(269,123),(304,137),(263,152),(251,153),(242,169),(221,171),(211,166),(209,199),(197,228),(180,241),(161,246),(143,244),(125,236),(109,228),(98,204),(95,184),(99,169),(77,171),(62,162),(55,150),(44,151)])
  # Exclude red fabric in peripheral gaps while retaining red accents in the eyes/mouth.
  inner=poly([(62,130),(70,100),(99,79),(126,65),(158,61),(194,70),(222,89),(242,114),(247,150),(232,165),(207,165),(211,191),(201,216),(183,237),(161,245),(139,240),(117,228),(103,201),(99,176),(105,160),(83,169),(67,157)])
  red=(r>g*1.65)&(r>b*1.5)&(r-g>30)
  remove(np.where((keep==0)|(red&(inner==0)),255,0).astype(np.uint8));cleanup(18)
 elif n==39:
  # Thin red fringe is original textile, not an outline. Preserve actual dark ink.
  red=(r>g*1.65)&(r>b*1.55)&(r-g>31)
  edge=cv2.erode((a>80).astype(np.uint8),np.ones((3,3),np.uint8))==0
  remove(np.where(red&edge,255,0).astype(np.uint8));
  eye=poly([(121,84),(143,70),(161,65),(178,65),(171,78),(166,91),(154,102),(138,103),(124,95)])
  add(eye);cleanup(10)
 elif n==40:
  # Recover the painted black inter-scale bands as a continuous strip; retain the open mouth and outer negative space.
  band=poly([(205,51),(224,49),(246,58),(265,78),(279,99),(278,119),(267,138),(251,153),(233,169),(209,184),(184,197),(160,210),(144,225),(137,228),(66,228),(76,213),(87,200),(106,184),(130,171),(155,160),(180,149),(201,137),(219,122),(229,105),(235,91),(231,76),(218,66)])
  add(band)
  # Fill smaller cross-bands between the cream segments, without extending silhouette.
  gaps=poly([(68,216),(80,200),(98,185),(122,171),(148,158),(171,149),(192,139),(214,124),(224,112),(233,115),(234,133),(221,151),(200,166),(172,181),(143,196),(115,211),(102,222),(91,229),(69,231)])
  # Keep the actual dark paint only in this interior polygon.
  ink=(r>=g*.98)&(g>=b*.91)&(r<150)&(g<120)&(b<105)
  add(np.where((gaps>0)&ink,255,0).astype(np.uint8));cleanup(12)
 elif n==44:
  # No isolated crumbs from linen outside the hammer/anvil/impact rays.
  cleanup(120)
  rr=np.zeros_like(a);rr[:20,290:]=255;rr[:6,:180]=255;rr[237:,:]=255;remove(rr)
 elif n==48:
  # The thin pale fragment beyond the right floodlight belongs to the canvas seam.
  rr=np.zeros_like(a);rr[:,330:]=255;remove(rr)
  # Restore painted dark crowd tiers and arch interiors, bounded by the visible curves.
  tiers=poly([(8,122),(31,106),(63,92),(100,81),(132,77),(167,76),(202,77),(238,84),(267,96),(295,107),(322,121),(322,176),(304,174),(277,163),(246,153),(211,147),(171,145),(132,147),(97,152),(65,160),(35,169),(9,182)])
  ink=(r>g*.98)&(g>b*.91)&(r<105)&(g<85)&(b<65)
  add(np.where((tiers>0)&ink,255,0).astype(np.uint8));cleanup(8)
 if n in changes:
  a[a<5]=0;a[a>250]=255
  Image.fromarray(np.dstack((rgb,a))).save(p/'cutout.png')
 im=Image.open(p/'cutout.png').convert('RGBA'); new=np.array(im)
 assert np.array_equal(new[:,:,:3],rgb) and np.array_equal(rgb,old[:,:,:3]);assert new[:,:,3].min()==0 and new[:,:,3].max()==255
 assert (n in changes)==(not np.array_equal(new[:,:,3],old[:,:,3]))
 if n not in changes: assert (p/'cutout.png').read_bytes()==(oldroot/e['id'].lower()/'cutout.png').read_bytes()
 assert (p/'source.png').read_bytes()==(oldroot/e['id'].lower()/'source.png').read_bytes()
 results.append(dict(e,alpha_coverage=round(float((new[:,:,3]>0).mean()),4),changed_alpha_pixels=int(np.count_nonzero(new[:,:,3]!=old[:,:,3])),correction=changes.get(n,'inchangé')))
 before.append(Image.fromarray(old));after.append(im)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,18);ft=ImageFont.truetype(font,24)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1400,1120),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P03-D02 | Seconde passe de détourage',font=ft,fill=fg)
 for i,im in enumerate(after):
  x=(i%4)*350;y=52+(i//4)*265;thumb=im.copy();thumb.thumbnail((310,225),Image.Resampling.LANCZOS);page.paste(thumb,(x+(350-thumb.width)//2,y+(225-thumb.height)//2),thumb);d.text((x+175,y+240),f"{results[i]['id']} · {results[i]['label']}",font=f,fill=fg,anchor='mt')
 page.save(proof/f'p03-d02-{mode}.jpg',quality=95,subsampling=0)
page=Image.new('RGB',(1120,1470),(230,228,219));d=ImageDraw.Draw(page);d.text((20,12),'BB — P03 | Comparaison D01 / D02',font=ft,fill='#25231f')
for row,n in enumerate(changes):
 i=n-33;y=48+row*282;d.text((25,y),f"{results[i]['id']} · {results[i]['label']}",font=f,fill='#25231f')
 for col,im in enumerate((before[i],after[i])):
  x=col*560;d.text((x+280,y+23),['D01','D02'][col],font=f,fill='#25231f',anchor='mt');im=im.copy();im.thumbnail((510,228));page.paste(im,(x+(560-im.width)//2,y+47+(228-im.height)//2),im)
page.save(proof/'p03-d02-comparaison.jpg',quality=95,subsampling=0)
(proof/'rapport-p03-d02.json').write_text(json.dumps({**oldreport,'stage':'D02','status':'candidate_pending_review','method':'localized alpha edits only; no RGB edits, no generation','corrected':list(changes),'unchanged':11,'results':results},ensure_ascii=False,indent=2))
z=Path('/mnt/data/BB-P03-emblemes-peints-D02.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(out.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(out))
with zipfile.ZipFile(z) as zz: assert zz.testzip() is None;print(len(zz.namelist()),z.stat().st_size)
print([(e['id'],e['changed_alpha_pixels']) for e in results if e['changed_alpha_pixels']])
