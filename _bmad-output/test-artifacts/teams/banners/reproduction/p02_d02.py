from pathlib import Path
import cv2,numpy as np,json,hashlib,zipfile,shutil
from PIL import Image,ImageDraw,ImageFont
base=Path('/mnt/data'); old=base/'BB-P02-peinture-detourage-verifie'; root=base/'BB-P02-peinture-detourage-D02'; sub=Path('assets/teams/banners/emblems'); psub=Path('_bmad-output/test-artifacts/teams/banners'); proof=root/psub;proof.mkdir(parents=True,exist_ok=True)
report=json.loads((old/psub/'rapport-p02.json').read_text()); src=base/report['source']; a=np.array(Image.open(src).convert('RGB')); H,W=a.shape[:2]; r,g,b=a.astype(float).transpose(2,0,1)
cream=(r>100)&(g>65)&(g>r*.56)&(r>b+22)&(g>b+7)
red=(r>g*1.65)&(r>b*1.65)&(r-g>34)&(r>65)
def poly(pts):
 m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(pts,np.int32)],255);return m
def close(m,k):return cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,k))
def clean(m,n=20):
 k,l,s,_=cv2.connectedComponentsWithStats(m,8);lut=np.zeros(k,np.uint8);lut[1:]=np.where(s[1:,4]>=n,255,0);return lut[l]
def pix(cond,roi):return np.where(cond&(roi>0),255,0).astype(np.uint8)
def merge(*m):return np.maximum.reduce(m)
def softened(m):
 m=cv2.GaussianBlur(m,(3,3),.42);m[m<5]=0;m[m>250]=255;return m
before=[];after=[];new=[]
for row in report['results']:
 ident=row['id']; n=int(ident[1:]); fold=old/sub/ident.lower(); dest=root/sub/ident.lower();dest.mkdir(parents=True,exist_ok=True); im=Image.open(fold/'cutout.png').convert('RGBA'); before.append(im.copy()); arr=np.array(im);x,y,X,Y=row['source_bbox']; assert np.array_equal(arr[:,:,:3],a[y:Y,x:X]); m=np.zeros((H,W),np.uint8);m[y:Y,x:X]=np.where(arr[:,:,3]>127,255,0).astype(np.uint8); prev=m.copy(); note='inchangé';
 if n==17:
  # extend only into the two red painted band stripes, following the original curved outline
  band=poly([(89,156),(121,144),(156,135),(190,130),(224,130),(258,135),(291,144),(333,158),(326,218),(299,211),(262,204),(225,202),(189,203),(151,209),(103,220)])
  # use vertical closing to bridge band stripes, limited to narrow original boundary
  m=merge(m,close(m,(3,19)) & band);note='raccord des bandes de la couronne et conservation des losanges'
 elif n==18:
  # recover slender leaf stems and inner crown stripe without bridging open branches
  band=poly([(496,132),(525,125),(551,121),(574,120),(601,121),(625,125),(649,132),(646,161),(620,155),(596,151),(574,150),(550,151),(525,155),(500,162)])
  m=merge(close(m,(3,3)),close(m,(3,13))&band);note='petites lacunes de peinture et raccord de la bande'
 elif n==20:
  # dark painted grooves in both blades and grips, not the purple field
  m=merge(m,close(m,(7,7)));note='récupération des traits internes et segments des poignées'
 elif n==22:
  # original circular red ring: both sides of the spear, plus its dark inner edge only near red
  roi=poly([(418,374),(482,349),(449,303),(504,327),(551,301),(577,262),(590,301),(635,316),(716,299),(689,344),(739,392),(687,411),(720,468),(661,455),(637,494),(605,470),(581,501),(557,464),(517,467),(473,485),(491,445),(424,428),(474,400)])
  # allow red pixels in entire original tile; strongest red only; reject stray fabric flecks
  rect=poly([(419,261),(741,261),(741,500),(419,500)])
  ring=clean(close(pix(red,rect),(3,3)),500)
  m=merge(m,ring);note='récupération de la moitié manquante de l’anneau rouge'
 elif n==27:
  # close minute gaps in ivory pigment only, preserving red negative space
  m=merge(m,close(m,(3,3)));note='micro-lacunes des langues claires ; fond rouge exclu'
 if np.array_equal(m,prev):
  for name in ['source.png','cutout.png']:shutil.copy2(fold/name,dest/name)
  out=im; box=[x,y,X,Y]; note='inchangé'
 else:
  alpha=softened(m); yy,xx=np.where(alpha>0);box=[max(0,int(xx.min())-4),max(0,int(yy.min())-4),min(W,int(xx.max())+5),min(H,int(yy.max())+5)];x1,y1,x2,y2=box;rgb=a[y1:y2,x1:x2];out=Image.fromarray(np.dstack([rgb,alpha[y1:y2,x1:x2]]));Image.fromarray(rgb).save(dest/'source.png');out.save(dest/'cutout.png')
 check=np.array(Image.open(dest/'cutout.png')); assert np.array_equal(check[:,:,:3],np.array(Image.open(dest/'source.png'))); assert np.array_equal(check[:,:,:3],a[box[1]:box[3],box[0]:box[2]]);assert check[:,:,3].min()==0 and check[:,:,3].max()==255
 after.append(out);new.append(dict(row,source_bbox=box,size=out.size,alpha_coverage=round(float((check[:,:,3]>0).mean()),4),correction=note,changed_pixels=int(np.count_nonzero(m!=prev))))
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,18);ft=ImageFont.truetype(font,25)
def paste(page,im,box):
 x,y,w,h=box; t=im.copy();t.thumbnail((w,h),Image.Resampling.LANCZOS);page.paste(t,(x+(w-t.width)//2,y+(h-t.height)//2),t)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1400,1120),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P02-D02 | Seconde passe des emblèmes peints',font=ft,fill=fg)
 for i,im in enumerate(after):
  x=i%4*350;y=52+i//4*265;paste(page,im,(x+20,y,310,225));d.text((x+175,y+240),f"{new[i]['id']} · {new[i]['label']}",font=f,fill=fg,anchor='mt')
 page.save(proof/f'p02-d02-{mode}.jpg',quality=95,subsampling=0)
inds=[i for i,v in enumerate(new) if v['changed_pixels']];page=Image.new('RGB',(1400,300*len(inds)+65),(230,228,219));d=ImageDraw.Draw(page);d.text((20,15),'P02 — Comparaison D01 / D02 (mêmes pixels source)',font=ft,fill=(25,25,25));
for j,i in enumerate(inds):
 y=60+300*j;d.text((20,y),f"{new[i]['id']} · {new[i]['label']}",font=f,fill=(25,25,25));d.text((350,y),'D01',font=f,fill=(25,25,25));d.text((1050,y),'D02',font=f,fill=(25,25,25));paste(page,before[i],(20,y+28,660,255));paste(page,after[i],(720,y+28,660,255))
page.save(proof/'p02-d02-comparaison.jpg',quality=95,subsampling=0)
(proof/'rapport-p02-d02.json').write_text(json.dumps(dict(stage='P02-D02',source=src.name,sha256=hashlib.sha256(src.read_bytes()).hexdigest(),status='candidate',method='alpha only; RGB unchanged; red-on-red ambiguity in flame remains',results=new),ensure_ascii=False,indent=2))
z=base/'BB-P02-emblemes-peints-D02.zip';
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(root.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(root))
with zipfile.ZipFile(z) as zz:assert zz.testzip() is None;print(len(zz.namelist()),z.stat().st_size)
print([(v['id'],v['changed_pixels']) for v in new])
