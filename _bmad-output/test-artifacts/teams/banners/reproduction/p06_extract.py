from pathlib import Path
import cv2,numpy as np,json,hashlib,zipfile
from PIL import Image,ImageDraw,ImageFont
src=Path('/mnt/data/a_detailed_flat_painted_heraldic_patchwork_image.png'); a=np.array(Image.open(src).convert('RGB')); H,W=a.shape[:2]; sx=W/1200;sy=H/800
r,g,b=a.astype(np.float32).transpose(2,0,1)
cream=(r>112)&(g>65)&(g>r*.53)&(r>b+25)&(g>b+9)
warm=(r>110)&(g>61)&(g>r*.38)&(r>b+30)&(g>b+7)
red=(r>70)&(r>g*1.52)&(r>b*1.45)&(r-g>30)
dark=(r<132)&(g<110)&(b<96)&(r>=g*.88)
def poly(p):
 m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.rint(np.array(p)*[sx,sy]).astype(np.int32)],255);return m
def rect(x,y,X,Y):return poly([(x,y),(X,y),(X,Y),(x,Y)])
def pix(c,m):return np.where(c&(m>0),255,0).astype(np.uint8)
def union(*m):return np.maximum.reduce(m)
def clean(m,area=35,close=3,holes=65):
 if close:m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(close,close)))
 n,l,s,_=cv2.connectedComponentsWithStats(m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]>=area,255,0);m=lut[l]
 if holes:
  n,l,s,_=cv2.connectedComponentsWithStats(255-m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]<=holes,255,0);m=np.maximum(m,lut[l])
 return m
def col(c,roi,area=35,holes=80,close=3):return clean(pix(c,roi),area,close,holes)
def outer(m,area=50):
 c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);o=np.zeros_like(m)
 for p in c:
  if cv2.contourArea(p)>=area:cv2.drawContours(o,[p],-1,255,-1)
 return o
def top(m,k=1):
 n,l,s,_=cv2.connectedComponentsWithStats(m,8);ids=np.argsort(s[1:,4])[-k:]+1;return np.where(np.isin(l,ids),255,0).astype(np.uint8)
M=[]
# Eagle, crown, wing openings; isolate warm ink against red.
M.append(col(cream,rect(22,11,245,200),38,130))
# Boar: light mane, dark painted eye and details stay within small holes.
M.append(col(cream,rect(268,17,478,190),35,140))
# Raven and three red slashes on linen. Preserve black feathers and red strokes.
M.append(col(dark|red,rect(499,11,706,198),45,160))
# Ram skull with dark grooves retained inside horns.
M.append(col(cream,rect(724,20,940,191),45,180))
# Bull skull and ochre rays; retain all internal dark grooves.
M.append(col(warm,rect(966,11,1182,198),38,180))
# Wolf and full moon, including dark painted outline against the moon.
m=col(cream,rect(22,212,225,393),35,200); M.append(m)
# Talon, ochre strokes and dark talon outline. Restrict dark pigments to vicinity of main claw.
roi=rect(270,212,471,389);m=col(warm,roi,40,130);near=cv2.dilate(m,np.ones((9,9),np.uint8));M.append(clean(union(m,pix(dark,near&roi)),40,3,140))
# Scorpion: preserve spaces between legs, close only small internal breaks.
M.append(col(cream,rect(495,216,706,392),32,140,5))
# Alternate bear paw: dark ink and three red claws on linen.
M.append(col(dark|red,rect(761,214,923,391),45,100))
# Bear face: retain dark mouth/teeth inside the central muzzle, no textile around fringe.
m=col(cream,rect(975,220,1176,396),35,140);m=union(m,outer(col(cream,rect(1025,245,1129,378),35,140),50)&poly([(1040,257),(1118,254),(1132,285),(1119,342),(1090,378),(1059,372),(1038,337),(1027,285)]));M.append(m)
# Triskell, no background inside spiral.
M.append(col(cream,rect(33,408,221,570),60,100))
# Ermine plus slashes.
M.append(col(dark|red,rect(263,404,468,580),35,95))
# Fleur de lys, preserve spaces.
M.append(col(cream,rect(518,404,684,578),50,100))
# Lion passant.
M.append(col(cream,rect(724,417,945,563),30,150))
# Horse: four hooves and tail, no frame.
M.append(col(cream,rect(986,403,1179,576),35,130))
# Three-point wheel; central opening and spaces between spokes remain transparent.
M.append(col(cream,rect(36,590,221,779),50,90))
# Calligraphic seal: retain red ring and character, no linen.
M.append(col(red,rect(264,590,463,784),45,100))
# Skull and crossed bones; dark cavities in skull are part of painted drawing.
m=col(cream,rect(505,592,686,778),45,100); M.append(union(m,outer(col(cream,rect(545,594,643,714),80,120),100)))
# Simple die: preserve the blue pips and edges, use outer contour only.
m=col(cream,rect(751,595,910,776),65,120); M.append(outer(clean(m,60,7,150),120))
# Falcon.
M.append(col(cream,rect(970,599,1181,778),35,160))
ids=[79,80,81,82,83,84,85,86,55,56,49,50,51,52,53,54,58,57,87,88]
names=['Aigle bicéphale','Tête de sanglier','Corbeau','Bélier','Corne de taureau','Loup hurlant','Serre d’aigle','Scorpion','Patte d’ours','Ours hurlant','Triskell','Hermine','Fleur de lys','Lion marchant','Cheval cabré','Triple rayon de paix','Symbole oriental','Crâne et cubitus','Dé à six faces','Faucon stylisé']
root=Path('/mnt/data/BB-P06-peinture-detourage-D01');proof=root/'_bmad-output/test-artifacts/teams/banners';proof.mkdir(parents=True,exist_ok=True)
def deliver():
 ims=[];results=[]
 for i,m in enumerate(M):
  m=cv2.GaussianBlur(m,(3,3),.42);m[m<5]=0;m[m>250]=255
  ys,xs=np.where(m>0);x,y,X,Y=max(0,xs.min()-4),max(0,ys.min()-4),min(W,xs.max()+5),min(H,ys.max()+5); box=list(map(int,[x,y,X,Y]));rgb=a[y:Y,x:X]; alpha=m[y:Y,x:X];im=Image.fromarray(np.dstack([rgb,alpha]));eid=f'e{ids[i]:03}';variant=8<=i<18
  folder=(proof/'variants/p06'/eid) if variant else (root/'assets/teams/banners/emblems'/eid);folder.mkdir(parents=True,exist_ok=True);Image.fromarray(rgb).save(folder/'source.png');im.save(folder/'cutout.png');assert np.array_equal(np.array(Image.open(folder/'cutout.png'))[:,:,:3],rgb);assert alpha.min()==0 and alpha.max()==255;ims.append(im);results.append({'id':eid.upper(),'printed_number':i+69,'label':names[i],'variant_of':eid.upper() if variant else None,'provisional_id':i>=18,'source_bbox':box,'size':im.size,'rgb_exact':True,'alpha_coverage':round(float((alpha>0).mean()),4),'path':str(folder.relative_to(root))})
 font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,17);ft=ImageFont.truetype(font,25)
 for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
  page=Image.new('RGB',(1600,1160),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P06-D01 | Détourage des 20 emblèmes peints',font=ft,fill=fg)
  for i,im in enumerate(ims):
   x=(i%5)*320;y=52+(i//5)*275;thumb=im.copy();thumb.thumbnail((285,235),Image.Resampling.LANCZOS);page.paste(thumb,(x+(320-thumb.width)//2,y+(235-thumb.height)//2),thumb);d.text((x+160,y+247),f'E{ids[i]:03}'+('v · ' if 8<=i<18 else ' · ')+names[i],font=f,fill=fg,anchor='mt')
  page.save(proof/f'p06-{mode}.jpg',quality=95,subsampling=0)
 (proof/'rapport-p06-d01.json').write_text(json.dumps({'source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'status':'candidate','method':'localized color masks; original RGB unchanged','source_limitations':['P06 painted sheet, not original concept board','E083 is a horned skull, as drawn in the source','variants of ten P04 emblems stored separately, no overwrite','E087/E088 provisional until catalogue consolidation'],'results':results},ensure_ascii=False,indent=2))
 z=Path('/mnt/data/BB-P06-emblemes-peints-D01.zip')
 with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
  for p in sorted(root.rglob('*')):
   if p.is_file():zz.write(p,p.relative_to(root))
 with zipfile.ZipFile(z) as zz:assert zz.testzip() is None; assert len([n for n in zz.namelist() if n.endswith('/cutout.png')])==20
 print(z,z.stat().st_size)
if __name__=='__main__':deliver()
