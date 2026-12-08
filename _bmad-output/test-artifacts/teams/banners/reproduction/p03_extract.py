from pathlib import Path
import cv2,numpy as np,json,hashlib,zipfile
from PIL import Image,ImageDraw,ImageFont
src=Path('/mnt/data/bannière_médiévale_aux_seize_emblèmes.png'); a=np.array(Image.open(src).convert('RGB')); H,W=a.shape[:2]; sx=W/1408;sy=H/1056
r,g,b=a.astype(np.float32).transpose(2,0,1)
cream=(r>105)&(g>65)&(g>r*.55)&(r>b+22)&(g>b+8)
red=(r>g*1.6)&(r>b*1.5)&(r-g>32)&(r>65)
dark=(r<115)&(g<94)&(b<72)&(r>g*.95)&(g>b*.95)
# deep brown ink on beige ground
dark2=(r<132)&(g<105)&(b<78)&(r>g*.97)
def poly(p):
 m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.rint(np.array(p)*[sx,sy]).astype(np.int32)],255);return m
def rect(x,y,X,Y):return poly([(x,y),(X,y),(X,Y),(x,Y)])
def pix(c,m):return np.where(c&(m>0),255,0).astype(np.uint8)
def union(*m):return np.maximum.reduce(m)
def clean(m,area=20,close=3,holes=25):
 if close:m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(close,close)))
 n,l,s,_=cv2.connectedComponentsWithStats(m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]>=area,255,0);m=lut[l]
 if holes:
  n,l,s,_=cv2.connectedComponentsWithStats(255-m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]<=holes,255,0);m=np.maximum(m,lut[l])
 return m
def outer(m,area=25):
 c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);o=np.zeros_like(m)
 for p in c:
  if cv2.contourArea(p)>=area:cv2.drawContours(o,[p],-1,255,-1)
 return o
def col(c,roi,area=20,holes=30):return clean(pix(c,roi),area,3,holes)
M=[]
# Orc skull with closed painted eye/mouth details, preserve dark outline on red background.
roi=poly([(63,138),(109,119),(104,45),(142,65),(189,59),(221,16),(237,59),(278,67),(328,54),(307,101),(312,127),(358,144),(309,158),(294,188),(271,185),(265,219),(243,245),(227,255),(204,253),(193,247),(169,234),(158,207),(156,179),(137,180),(116,165),(113,151)])
M.append(outer(col(cream|dark,roi,25,45),35))
# Dwarf helmet, wings, beard. Keep interior enclosed dark strokes, not the exterior fabric.
roi=poly([(394,42),(477,82),(489,82),(517,48),(550,21),(580,38),(614,67),(625,82),(691,45),(689,82),(675,112),(650,151),(636,160),(651,207),(652,251),(635,263),(610,260),(586,257),(552,265),(520,264),(489,257),(460,256),(446,243),(446,208),(458,162),(435,157),(418,120),(400,77)])
M.append(clean(pix(cream,roi),20,3,140))
# Elven tree: dark painted shape on linen. Preserve leaves separately.
M.append(col(dark2,rect(730,16,1032,262),20,22))
# Imperial eagle (two heads)
M.append(col(cream,poly([(1055,40),(1144,79),(1165,80),(1185,53),(1207,42),(1230,44),(1251,57),(1276,69),(1318,73),(1387,42),(1383,84),(1370,114),(1356,139),(1324,166),(1290,181),(1278,205),(1254,224),(1228,252),(1200,240),(1172,219),(1162,194),(1125,177),(1085,151),(1065,115),(1055,78)]),15,45))
# Griffin, dark interior strokes kept in enclosed areas
M.append(col(cream,rect(49,275,351,500),20,65))
# Chaos star, full cream arrowheads within red outline; keep red and dark edges, fill enclosed arrow forms
roi=poly([(388,379),(436,355),(463,346),(439,282),(508,319),(548,270),(582,319),(650,286),(624,350),(697,380),(629,408),(653,480),(585,450),(550,503),(516,451),(438,484),(465,410)])
M.append(outer(col(red|dark2,roi,18,35),30))
# Rat, cream skull and thin whiskers. Limit dark eye/teeth to inside visible shape.
roi=poly([(720,425),(750,393),(802,350),(856,320),(892,306),(940,290),(999,280),(992,312),(982,337),(1004,356),(1027,381),(1027,424),(1003,463),(981,482),(987,450),(960,478),(954,460),(930,482),(939,443),(897,446),(866,481),(835,486),(808,468),(789,438),(780,467),(766,475),(765,441),(748,463),(750,427),(735,440)])
M.append(col(cream|dark,roi,15,85))
# Snake: cream scales, preserve dark lines as paint through enclosed internal gaps; open mouth kept
roi=poly([(1066,423),(1091,402),(1142,380),(1121,345),(1119,317),(1150,302),(1180,289),(1222,280),(1262,280),(1300,287),(1337,310),(1355,337),(1359,372),(1338,412),(1308,440),(1272,468),(1230,500),(1114,500),(1130,474),(1162,448),(1216,422),(1255,395),(1279,361),(1271,348),(1232,350),(1215,386),(1192,414),(1169,420),(1144,408),(1125,422),(1099,446),(1085,449),(1101,416)])
M.append(col(cream,roi,15,95))
# Boar on linen: manually bound head, include pigments inside contour; claws independently masked.
boar=poly([(67,625),(84,649),(100,628),(134,608),(158,588),(179,556),(199,536),(217,517),(209,542),(240,512),(233,533),(265,516),(284,517),(273,532),(304,518),(331,515),(318,537),(348,543),(325,553),(359,573),(370,598),(342,585),(368,621),(370,647),(346,630),(357,668),(338,655),(333,689),(313,670),(308,703),(286,684),(273,721),(254,706),(235,735),(214,719),(194,736),(181,726),(157,735),(128,736),(103,727),(90,718),(91,705),(70,690),(68,675),(58,655)])
M.append(union(boar,col(red,rect(28,516,369,743),35,18)))
# Tentacles: preserve enclosed suction cup paint, retain open curls
M.append(col(cream,rect(392,519,691,744),22,180))
# mushroom: red cap and cream stems. avoid dark blue gaps. red paint separate from cloth.
roi=poly([(744,622),(764,588),(800,559),(833,532),(870,519),(908,520),(938,537),(965,561),(991,590),(1005,613),(1003,631),(981,644),(942,649),(912,655),(914,669),(957,660),(975,671),(993,698),(972,709),(970,731),(955,743),(926,742),(921,721),(907,710),(903,738),(890,745),(870,741),(850,745),(838,739),(826,717),(819,735),(804,741),(786,736),(788,714),(753,709),(750,695),(761,680),(795,660),(820,657),(827,649),(795,650),(767,643),(749,636)])
M.append(clean(pix(cream|red,roi),16,3,140))
# anvil and hammer: dark contour enclosing highlights; rays red on linen
roi=rect(1058,513,1369,743);m=col(dark2|red,roi,22,55)
# retain interiors of anvil and hammer, avoid ground in concave spaces
M.append(outer(m,30))
# tankard: exact outer shape with handle opening cut from red field. cream/ochre on red.
roi=poly([(96,817),(106,799),(119,788),(139,776),(165,763),(189,760),(209,768),(232,765),(251,783),(269,800),(270,819),(296,817),(310,831),(321,854),(323,899),(318,927),(303,948),(278,957),(277,989),(263,999),(223,1004),(171,1004),(124,995),(99,980),(98,955),(100,924),(101,900),(95,878),(101,856),(93,845)])
m=col(cream|dark,roi,22,120);M.append(m)
# scales: dark outlines and red claw motifs; fill only enclosed bowl/shaft/base interiors, keep triangular spaces
roi=rect(387,760,691,1025);m=col(dark2|red,roi,18,22)
# preserve lighter pigment inside these parts via locally filled contour
parts=[rect(494,817,572,963),rect(471,959,599,1024),poly([(397,899),(506,899),(495,917),(479,933),(456,943),(436,944),(416,931)]),poly([(563,900),(680,900),(668,923),(642,942),(618,946),(595,938),(577,921)]),rect(514,760,561,799)]
M.append(union(m,*[outer(pix(dark2,p),10) for p in parts]))
# bag and coins: cream and gold on purple, preserve dark lines enclosed
M.append(col(cream,rect(732,764,993,1018),22,160))
# stadium: preserve arches, crowd and field lines; dark red ground excluded outside
roi=poly([(1059,882),(1077,851),(1081,811),(1086,786),(1117,786),(1114,817),(1101,856),(1131,849),(1133,781),(1164,780),(1167,802),(1150,806),(1150,846),(1182,840),(1184,773),(1221,773),(1221,800),(1202,802),(1202,840),(1243,845),(1244,794),(1280,790),(1280,813),(1262,816),(1263,851),(1300,860),(1308,801),(1338,797),(1344,827),(1332,830),(1340,877),(1372,888),(1374,982),(1365,997),(1344,979),(1311,960),(1280,954),(1299,1000),(1144,1000),(1169,958),(1122,966),(1086,990),(1057,1010)])
M.append(col(cream|dark,roi,12,30))
# Refine connected foreground while preserving individual thin painted elements.
def top(m,nkeep=1):
 n,l,st,_=cv2.connectedComponentsWithStats(m,8); inds=np.argsort(st[1:,4])[-nkeep:]+1; return np.where(np.isin(l,inds),255,0).astype(np.uint8)
# exclude deep blue/purple cloth by using warm black pigment only in actual design zones
ink=(r>g*1.04)&(g>b*1.06)&(r<128)&(g<102)&(b<78)
# dark pixels near cream strokes can be original ink; limit to a short neighborhood
def inknear(m,roi,radius=5):
 near=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(radius*2+1,radius*2+1)))
 return union(m,pix(ink,cv2.bitwise_and(near,roi)))
# restore original painted black lines in dwarf beard and helmet, without including blue textile
roi=rect(392,24,695,263);M[1]=clean(inknear(col(cream,roi,50,45),roi,5),70,3,200)
M[2]=clean(M[2],65,3,22)
M[3]=clean(col(cream,rect(1055,40,1390,253),55,50),55,3,40)
roi=rect(51,277,351,500);M[4]=clean(inknear(col(cream,roi,65,65),roi,5),80,3,100)
# keep rat eye, but no rectangular swaths of red: remove red pixels outside light silhouette
roi=rect(719,282,1032,486);m=col(cream,roi,30,65);M[6]=clean(inknear(m,roi,3),45,3,100)
# retain dark-scale bands on blue ground as paint, keep actual opening in mouth
roi=rect(1067,280,1360,502);m=col(cream,roi,35,45);M[7]=clean(inknear(m,roi,5),45,3,160)
# replace angular silhouette of boar with actual dark ink boundaries; keep enclosed light pigments
roi=rect(55,514,370,743);m=col(dark2,roi,65,35);M[8]=union(outer(top(m,1),30),clean(pix(red,rect(32,519,362,740)),130,3,12))
# preserve dark suction cups and internal contour, eliminate seam fragments
roi=rect(392,518,690,741);m=col(cream,roi,70,25);M[9]=clean(inknear(m,roi,4),75,3,300)
# mushroom undersides: black/brown pigment next to cream and red cap
roi=rect(742,517,1005,742);m=col(cream|red,roi,60,55);M[10]=clean(inknear(m,roi,6),75,3,180)
# anvil keep only substantial regions, no stray canvas corners
M[11]=clean(M[11],110,3,55)
# tankard: use cream and warm ink only inside actual tankard, cut through handle
roi=rect(93,759,325,1004);m=col(cream,roi,45,65);M[12]=clean(inknear(m,roi,6),75,3,180)
# scales: clean canvas flecks and fill the actual bowls, retain red claw motifs
M[13]=clean(M[13],100,3,55)
# money bag and coins retain interior line work, exclude stray fabric
roi=rect(732,764,993,1018);m=col(cream,roi,65,55);M[14]=clean(inknear(m,roi,4),75,3,200)
# stadium: precise body bounded separately, light flags and poles from actual pigment, no red rectangles
roi=rect(1053,770,1380,1012);m=col(cream,roi,14,25)
body=poly([(1058,883),(1079,865),(1111,855),(1150,843),(1194,840),(1237,842),(1283,851),(1327,865),(1373,889),(1371,979),(1351,965),(1326,951),(1292,941),(1259,934),(1234,929),(1204,926),(1172,929),(1143,935),(1117,944),(1090,957),(1057,983)])
# interior field lines intentionally separated from background
M[15]=union(clean(m,14,3,28),pix(ink,body))
# Final isolated debris cleanup; maintain separate real decorative strokes.
M[1]=clean(M[1],230,3,200)
M[3]=top(M[3],1)
M[7]=clean(M[7],100,3,160)
M[9]=outer(clean(M[9],180,3,200),120)
M[11]=clean(M[11],290,3,55)
M[11][rect(1347,514,1369,538)>0]=0
M[13]=clean(M[13],250,3,55)
# Restore original light paint inside closed bowl and crossbar contours of scales.
M[13]=union(M[13],poly([(406,908),(500,908),(494,920),(478,934),(453,940),(433,935),(419,925)]),poly([(568,910),(673,910),(664,923),(649,935),(624,941),(601,936),(581,922)]),poly([(456,809),(488,798),(516,798),(535,802),(550,799),(573,798),(604,806),(621,813),(613,821),(584,815),(558,810),(534,815),(510,811),(484,815),(459,819)]))
M[15]=clean(M[15],30,3,28)
assert len(M)==16
root=Path('/mnt/data/BB-P03-peinture-detourage-D01');proof=root/'_bmad-output/test-artifacts/teams/banners';proof.mkdir(parents=True,exist_ok=True)
names=['Crâne orc','Barbe naine','Arbre elfique','Aigle impérial','Griffon','Étoile du Chaos','Rat','Serpent','Sanglier','Tentacules','Champignon','Enclume','Chope','Balance','Bourse','Stade']
ims=[];results=[]
for i,m in enumerate(M):
 m=cv2.GaussianBlur(m,(3,3),.42);m[m<5]=0;m[m>250]=255
 ys,xs=np.where(m>0);x,y,X,Y=max(0,xs.min()-4),max(0,ys.min()-4),min(W,xs.max()+5),min(H,ys.max()+5); box=list(map(int,[x,y,X,Y]));rgb=a[y:Y,x:X]; alpha=m[y:Y,x:X];im=Image.fromarray(np.dstack([rgb,alpha]));folder=root/f'assets/teams/banners/emblems/e{i+33:03}';folder.mkdir(parents=True,exist_ok=True);Image.fromarray(rgb).save(folder/'source.png');im.save(folder/'cutout.png');assert np.array_equal(np.array(Image.open(folder/'cutout.png'))[:,:,:3],rgb);assert alpha.min()==0 and alpha.max()==255;ims.append(im);results.append({'id':f'E{i+33:03}','label':names[i],'source_bbox':box,'size':im.size,'rgb_exact':True,'alpha_coverage':round(float((alpha>0).mean()),4)})
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,18);ft=ImageFont.truetype(font,24)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1400,1120),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P03-D01 | Détourage des 16 emblèmes peints',font=ft,fill=fg)
 for i,im in enumerate(ims):
  x=(i%4)*350;y=52+(i//4)*265;thumb=im.copy();thumb.thumbnail((310,225),Image.Resampling.LANCZOS);page.paste(thumb,(x+(350-thumb.width)//2,y+(225-thumb.height)//2),thumb);d.text((x+175,y+240),f'E{i+33:03} · {names[i]}',font=f,fill=fg,anchor='mt')
 page.save(proof/f'p03-{mode}.jpg',quality=95,subsampling=0)
(proof/'rapport-p03-d01.json').write_text(json.dumps({'source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'status':'candidate','method':'localized color masks and manual alpha boundaries, unmodified RGB','source_choice':'first painted P03 version retains double-headed eagle, chaos star and original stadium better than later variants','results':results},ensure_ascii=False,indent=2))
z=Path('/mnt/data/BB-P03-emblemes-peints-D01.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(root.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(root))
with zipfile.ZipFile(z) as zz:assert zz.testzip() is None
print(z,z.stat().st_size)
