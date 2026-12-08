from pathlib import Path
import cv2,numpy as np,json,hashlib,zipfile
from PIL import Image,ImageDraw,ImageFont
src=Path('/mnt/data/a_detailed_description_a_textured_hand_painted_m.png'); a=np.array(Image.open(src).convert('RGB')); H,W=a.shape[:2]; sx=W/1376;sy=H/1101
r,g,b=a.astype(np.float32).transpose(2,0,1)
cream=(r>112)&(g>65)&(g>r*.53)&(r>b+25)&(g>b+9)
warm=(r>105)&(g>39)&(r>b+36)&(g>b+6)
red=(r>75)&(r>g*1.52)&(r>b*1.45)&(r-g>30)
dark=(r<132)&(g<108)&(b<86)&(r>=g*.95)
def poly(p):
 m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.rint(np.array(p)*[sx,sy]).astype(np.int32)],255);return m
def rect(x,y,X,Y):return poly([(x,y),(X,y),(X,Y),(x,Y)])
def pix(c,m):return np.where(c&(m>0),255,0).astype(np.uint8)
def union(*m):return np.maximum.reduce(m)
def clean(m,area=40,close=3,holes=55):
 if close:m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(close,close)))
 n,l,s,_=cv2.connectedComponentsWithStats(m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]>=area,255,0);m=lut[l]
 if holes:
  n,l,s,_=cv2.connectedComponentsWithStats(255-m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]<=holes,255,0);m=np.maximum(m,lut[l])
 return m
def outer(m,area=50):
 c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);o=np.zeros_like(m)
 for p in c:
  if cv2.contourArea(p)>=area:cv2.drawContours(o,[p],-1,255,-1)
 return o
def col(c,roi,area=45,holes=65):return clean(pix(c,roi),area,3,holes)
def top(m,k=1):
 n,l,s,_=cv2.connectedComponentsWithStats(m,8);ids=np.argsort(s[1:,4])[-k:]+1;return np.where(np.isin(l,ids),255,0).astype(np.uint8)
def fillpoly(p):return poly(p)
M=[]
# Pig on spit, flames and steam. Warm pigments on red ground; use local outline for body.
roi=rect(19,31,293,280);m=col(cream,roi,42,100); M.append(m)
# Pretzel on navy: retain studs and internal shading, preserve open holes
roi=rect(316,65,551,259); m=col(warm,roi,100,180);M.append(m)
# Cleaver, original dark outer ink on linen; outline of blade/handle traced to bound pigment
m=poly([(567,252),(578,229),(623,174),(640,166),(748,28),(815,91),(812,107),(701,242),(658,205),(616,262),(600,280),(584,278),(569,268)]);M.append(m)
# sausage and skewer: warm against purple, fill holes only small enough to preserve spiral negative space
roi=rect(835,25,1072,283);m=col(warm,roi,45,230);M.append(m)
# paired dice, outer boundary of both bodies and pips remain opaque
roi=rect(1102,49,1339,282);m=col(cream,roi,100,180);M.append(outer(m,120))
# skull and laurels: preserve individual leaves; fill skull eyes and nose within existing skull contour
roi=rect(29,314,285,538);m=col(cream,roi,50,100);sk=rect(92,341,221,497);M.append(union(m,outer(col(cream,sk,100,100),150)))
# spiked club, restore warm inner ink in handle and spikes with local silhouette
roi=rect(324,308,549,538);m=col(cream,roi,40,130);M.append(m)
# brass knuckles, keep all finger and grip holes transparent
roi=rect(568,345,813,504);M.append(col(cream,roi,100,100))
# barrel: silhouette enclosing radiation mark and drips; dark blue exterior not included
roi=rect(875,313,1043,540);m=col(warm,roi,90,120);M.append(outer(top(m),200))
# gas mask on beige: dark boundary and filled lenses/filters, preserve exterior gap between filters
roi=rect(1114,302,1343,546);m=col(dark,roi,65,80);M.append(outer(m,130))
# warning sign: cream/ochre + red border, closed triangular outline
roi=rect(31,565,282,785);m=col(warm,roi,100,180);M.append(outer(top(m),300))
# radio tower: keep structural gaps and radio waves
roi=rect(309,566,544,791);M.append(col(warm,roi,50,80))
# jerrycan: keep handle opening transparent. Polygon along existing dark outline.
m=poly([(604,623),(620,614),(604,593),(639,571),(659,596),(676,570),(760,564),(776,572),(787,592),(785,757),(775,779),(758,789),(622,785),(605,767)]);hole=poly([(684,609),(696,591),(744,588),(730,609)]);m[hole>0]=0;M.append(m)
# communication rune + waves
roi=rect(835,572,1074,779);M.append(col(cream,roi,65,50))
# crossed fork and knife, preserve spaces between tines
roi=rect(1124,568,1333,779);M.append(col(cream,roi,50,85))
# hand holding knife: retain dark ink and red details inside exact silhouette, avoid red cloth
roi=rect(50,803,222,1075);m=col(cream,roi,70,130);M.append(m)
# crescent and star on navy, keep negative space
roi=rect(324,828,546,1045);M.append(col(cream,roi,100,85))
# skull die, fill interior pips and skull
roi=rect(585,828,785,1045);m=col(cream,roi,100,120);M.append(outer(top(m),200))
# sickle on navy: warm edge and handle; avoid enclosing crescent opening
roi=rect(844,811,1047,1067);M.append(col(warm,roi,60,130))
# radiation symbol on linen: trace outside edge using original dark rim
roi=rect(1097,808,1356,1068);m=col(dark,roi,70,90);M.append(outer(top(m),300))
# Refine masks after visual review. Only alpha is changed.
M[3]=top(clean(M[3],110,5,170),1)
# barrel: retain the original painted dark drips and continuous bottom rim
M[8]=poly([(881,333),(891,322),(914,316),(950,314),(997,317),(1027,324),(1038,335),(1035,347),(1025,355),(1026,382),(1034,388),(1033,399),(1026,407),(1026,454),(1034,463),(1032,474),(1024,480),(1028,505),(1037,518),(1034,528),(1015,536),(983,541),(932,540),(903,535),(886,528),(879,517),(885,506),(888,477),(879,469),(880,461),(890,453),(891,410),(881,402),(880,391),(890,382),(889,350),(881,342)])
# erase isolated canvas bits next to antenna
M[11]=clean(M[11],115,3,80)
# restore the continuous outline of the hand, cuff, hilt and blade
M[15]=poly([(54,910),(60,888),(78,881),(98,870),(105,851),(116,831),(130,820),(149,819),(148,808),(160,804),(180,806),(187,816),(199,824),(203,835),(211,839),(218,852),(215,864),(210,872),(218,882),(213,895),(205,905),(212,918),(205,932),(196,938),(199,951),(187,960),(185,988),(177,1024),(165,1068),(156,1075),(150,1059),(144,1035),(140,1007),(141,955),(127,954),(118,944),(108,949),(91,951),(76,956),(62,970),(56,950)])
# skull die: preserve the dark painted contours separating the faces
M[17]=poly([(588,872),(675,828),(693,828),(771,857),(781,871),(784,985),(775,999),(698,1042),(682,1043),(594,1000),(585,985)])
# small gaps in crossed utensils and sickle are pigment, not canvas
M[14]=clean(M[14],55,5,150)
M[18]=clean(M[18],65,5,170)
names=['Cochon rôti','Bretzel clouté','Hachoir de boucher','Saucisse en spirale','Deux dés croisés','Pièce au crâne','Matraque','Poing américain','Baril radioactif','Masque à gaz','Panneau de danger','Tour de transmission','Bidon d’essence','Rune de communication','Fourchette et couteau','Main au couteau','Croissant et étoile','Dé à tête de crâne','Faucille','Symbole nucléaire']
root=Path('/mnt/data/BB-P05-peinture-detourage-D01');proof=root/'_bmad-output/test-artifacts/teams/banners';proof.mkdir(parents=True,exist_ok=True)
ims=[];results=[]
for i,m in enumerate(M):
 m=cv2.GaussianBlur(m,(3,3),.42);m[m<5]=0;m[m>250]=255
 ys,xs=np.where(m>0);x,y,X,Y=max(0,xs.min()-4),max(0,ys.min()-4),min(W,xs.max()+5),min(H,ys.max()+5); box=list(map(int,[x,y,X,Y]));rgb=a[y:Y,x:X]; alpha=m[y:Y,x:X];im=Image.fromarray(np.dstack([rgb,alpha]));folder=root/f'assets/teams/banners/emblems/e{i+59:03}';folder.mkdir(parents=True,exist_ok=True);Image.fromarray(rgb).save(folder/'source.png');im.save(folder/'cutout.png');assert np.array_equal(np.array(Image.open(folder/'cutout.png'))[:,:,:3],rgb);assert alpha.min()==0 and alpha.max()==255;ims.append(im);results.append({'id':f'E{i+59:03}','label':names[i],'source_bbox':box,'size':im.size,'rgb_exact':True,'alpha_coverage':round(float((alpha>0).mean()),4)})
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,17);ft=ImageFont.truetype(font,25)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1600,1160),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P05-D01 | Détourage des 20 emblèmes peints',font=ft,fill=fg)
 for i,im in enumerate(ims):
  x=(i%5)*320;y=52+(i//5)*275;thumb=im.copy();thumb.thumbnail((285,235),Image.Resampling.LANCZOS);page.paste(thumb,(x+(320-thumb.width)//2,y+(235-thumb.height)//2),thumb);d.text((x+160,y+247),f'E{i+59:03} · {names[i]}',font=f,fill=fg,anchor='mt')
 page.save(proof/f'p05-{mode}.jpg',quality=95,subsampling=0)
(proof/'rapport-p05-d01.json').write_text(json.dumps({'source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'status':'candidate','method':'localized color masks and manual alpha boundaries, unmodified RGB','source_choice':'P05 painted 20-symbol version, not the original concept board','source_limitations':['E060 has studs but no external spikes','E064 no external coin rim','E076 static die, no motion strokes'],'results':results},ensure_ascii=False,indent=2))
z=Path('/mnt/data/BB-P05-emblemes-peints-D01.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(root.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(root))
with zipfile.ZipFile(z) as zz:assert zz.testzip() is None; assert len([n for n in zz.namelist() if n.endswith('/cutout.png')])==20
print(z,z.stat().st_size)
