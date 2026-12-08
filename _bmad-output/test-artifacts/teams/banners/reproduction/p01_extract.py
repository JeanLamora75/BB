from pathlib import Path
import cv2,numpy as np,json,hashlib,zipfile
from PIL import Image,ImageDraw,ImageFont
src=Path('/mnt/data/a_detailed_textured_illustration_a_grid_like_coll.png')
a=np.array(Image.open(src).convert('RGB')); H,W=a.shape[:2]; print(W,H)
assert (W,H)==(1536,1024)
r,g,b=a.astype(np.float32).transpose(2,0,1)
hsv=cv2.cvtColor(a,cv2.COLOR_RGB2HSV); h,s,v=hsv.transpose(2,0,1)
# masks for pigment groups. Use localized ROIs; never redraw RGB.
cream=(r>105)&(g>75)&(r-b>12)&(g>b+5)&(g>r*.59)
red=(r>g*1.60)&(r>b*1.48)&(r>55)&(s>105)
# warm/non-background pigment, including charcoal outlines, on cool fields
warm=(r>b*1.04)&(r>g*.96)&((r-b)>5)
# for blue background charcoal pixels: distinguish dark brown from navy
notblue=(r>b*.96)&(r>g*.92)
def poly(points):
 m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(points,np.int32)],255);return m

def rect(x0,y0,x1,y1):return poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
def pix(condition,roi):return np.where(condition & (roi>0),255,0).astype(np.uint8)
def union(*ms):return np.maximum.reduce(ms)
def clean(m,minarea=12,close=0,holes=0):
 if close:m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(close,close)))
 n,l,st,_=cv2.connectedComponentsWithStats(m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(st[1:,4]>=minarea,255,0);m=lut[l]
 if holes:
  n,l,st,_=cv2.connectedComponentsWithStats(255-m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(st[1:,4]<=holes,255,0);m=np.maximum(m,lut[l])
 return m
M=[]
# 1 oval ball, trace silhouette from source
M.append(poly([(104,192),(106,173),(116,151),(133,128),(155,104),(179,83),(207,67),(235,54),(259,47),(284,44),(308,45),(329,51),(347,62),(343,83),(334,105),(321,125),(305,143),(284,161),(260,176),(236,187),(212,195),(188,200),(160,203),(137,201),(117,196)]))
# 2 wings: cream segmentation within close silhouette, ball incl dark stitches and rim
wing=poly([(439,23),(457,49),(488,69),(523,88),(535,109),(533,137),(546,125),(573,111),(604,104),(633,102),(649,106),(648,87),(667,69),(700,47),(739,18),(739,48),(725,72),(750,60),(741,86),(717,111),(743,105),(724,130),(701,140),(727,141),(710,158),(687,163),(702,173),(675,181),(653,176),(629,194),(594,210),(552,221),(523,219),(505,216),(506,190),(484,184),(461,176),(483,162),(449,153),(429,139),(454,139),(435,119),(423,99),(450,111),(429,83),(425,70),(448,82),(435,55)])
ball=poly([(505,213),(508,188),(519,166),(539,144),(563,126),(590,113),(619,105),(640,105),(663,112),(669,120),(666,141),(653,162),(633,180),(606,198),(575,210),(544,218),(520,219)])
M.append(union(clean(pix(cream,wing),14,3,14),ball))
# 3 spiked ball outer polygon
M.append(poly([(829,198),(850,161),(824,150),(860,133),(839,86),(889,103),(907,85),(895,44),(935,67),(947,61),(952,22),(978,53),(1000,51),(1019,11),(1034,54),(1056,55),(1088,29),(1079,65),(1104,75),(1089,99),(1111,116),(1076,121),(1062,133),(1097,168),(1052,154),(1035,172),(1048,211),(1009,185),(990,192),(977,242),(952,201),(934,203),(899,243),(894,205),(869,205)]))
# 4 cup and leaves on purple. select warm bright, fill small enclosed holes, preserve actual gaps.
roi=poly([(1180,50),(1227,39),(1234,17),(1438,21),(1453,39),(1489,63),(1493,175),(1457,213),(1401,228),(1395,234),(1279,234),(1267,212),(1212,204),(1178,166)])
M.append(clean(pix(cream,roi),16,3,18))
# 5 helmet outer boundary; remove navy openings in cage, keep dark inner helmet and outlines
helmet=poly([(79,392),(113,377),(115,358),(87,322),(133,330),(151,309),(136,275),(169,295),(199,285),(225,282),(247,259),(249,287),(270,293),(293,315),(313,326),(318,350),(300,353),(305,373),(336,388),(336,402),(332,441),(321,466),(301,473),(253,466),(237,446),(205,449),(191,474),(164,478),(143,470),(118,445),(113,408)])
M.append(clean(pix(notblue | cream,helmet),12,3,30))
# 6 red star and fist; preserve paint, exclude beige textile
fist=poly([(493,491),(516,459),(501,445),(515,410),(531,397),(530,379),(517,341),(535,311),(557,288),(566,269),(579,262),(606,274),(619,280),(628,296),(643,303),(651,315),(663,317),(675,337),(663,361),(645,381),(633,406),(646,431),(639,461),(633,488),(604,489),(564,481),(547,493)])
star=poly([(485,254),(560,300),(633,294),(722,254),(677,325),(751,321),(689,351),(749,400),(670,390),(711,465),(643,420),(612,418),(535,430),(445,460),(493,402),(415,385),(505,355),(446,309),(516,327)])
M.append(union(fist,clean(pix(red,star),25,3,12)))
# 7 crossed axes cream/grey against red; region tight
axes=poly([(808,311),(842,331),(865,311),(880,295),(891,267),(921,283),(941,313),(943,339),(918,328),(910,350),(950,389),(980,360),(975,338),(980,313),(997,284),(1023,267),(1030,294),(1056,300),(1067,326),(1092,329),(1108,312),(1102,357),(1080,394),(1044,417),(1042,391),(1050,364),(1032,353),(980,410),(1044,463),(1025,483),(955,431),(890,483),(868,464),(931,409),(877,354),(867,375),(875,417),(851,407),(830,388),(813,351)])
M.append(clean(pix(~red,axes),12,3,20))
# 8 shield perimeter
M.append(poly([(1241,296),(1274,292),(1308,280),(1339,265),(1372,282),(1405,294),(1437,300),(1432,352),(1421,396),(1405,429),(1377,458),(1340,486),(1312,469),(1286,446),(1264,415),(1250,379),(1241,340)]))
# 9 skull perimeter trace
M.append(poly([(115,649),(130,627),(116,603),(118,574),(128,548),(144,529),(168,517),(195,509),(225,510),(255,517),(280,533),(298,556),(310,587),(308,613),(316,646),(302,669),(283,679),(270,677),(269,703),(251,714),(242,729),(228,720),(214,730),(200,718),(186,722),(173,708),(165,681),(145,682)]))
# 10 skull and spiked football. boundaries manually tracked from visible edges
sk=poly([(526,593),(524,563),(536,538),(554,523),(577,516),(606,516),(629,528),(642,547),(648,578),(650,596),(641,608),(629,613),(629,629),(614,638),(602,628),(588,641),(574,633),(559,638),(551,622),(535,614)])
ball10=poly([(429,643),(483,653),(460,560),(517,613),(540,630),(563,635),(588,633),(614,634),(637,629),(658,611),(708,557),(681,634),(734,635),(694,666),(694,691),(680,705),(654,719),(622,727),(584,732),(545,727),(514,718),(484,699),(482,681)])
M.append(union(sk,ball10))
# 11 bones cream plus red streaks on blue, restricted
roi11=poly([(837,547),(861,544),(866,519),(902,518),(907,545),(952,575),(1017,544),(1020,519),(1063,519),(1067,546),(1088,551),(1088,580),(1071,598),(1071,644),(1086,663),(1093,690),(1072,726),(1039,730),(1008,697),(962,665),(909,703),(899,726),(862,728),(856,698),(837,692),(839,666),(862,650),(906,626),(870,602),(852,596)])
M.append(clean(pix(cream|red,roi11),14,3,18))
# 12 mouth outline plus drips. teeth beige same as background, use local polygon
jaw=poly([(1196,628),(1200,603),(1217,581),(1231,563),(1237,545),(1250,531),(1265,525),(1280,537),(1292,520),(1307,514),(1324,530),(1338,515),(1352,513),(1366,526),(1380,514),(1397,513),(1414,527),(1428,541),(1433,562),(1429,587),(1414,605),(1423,599),(1436,597),(1446,616),(1454,644),(1453,666),(1441,686),(1426,697),(1426,726),(1418,738),(1413,706),(1398,701),(1389,716),(1373,720),(1355,707),(1340,715),(1325,710),(1310,719),(1297,714),(1286,726),(1279,714),(1265,707),(1258,718),(1245,714),(1237,695),(1223,696),(1209,684),(1204,725),(1197,739),(1196,692),(1207,666),(1212,650)])
M.append(jaw)
# 13 eye, original jagged eyebrow and iris, preserve red drips
roi13=poly([(45,921),(103,849),(166,776),(181,771),(168,803),(243,759),(233,788),(283,764),(288,778),(375,761),(337,784),(331,815),(339,843),(334,869),(319,899),(296,922),(270,941),(260,958),(254,984),(249,961),(235,944),(226,1002),(219,956),(191,949),(184,1002),(178,958),(159,944),(138,939),(116,925),(101,909)])
core=poly([(48,918),(108,843),(174,770),(166,797),(244,760),(233,785),(285,763),(279,780),(375,762),(330,786),(323,803),(327,836),(322,864),(309,894),(288,916),(259,932),(230,939),(197,937),(167,928),(140,915),(122,894),(104,896)])
M.append(union(clean(pix(cream|red|((r<95)&(g<85)&(b<70)&(r>b*1.24)&(g>b*1.08)),core),12,3,15),clean(pix(red,roi13),13,3,10)))
# 14 red slashes
M.append(clean(pix(red,union(poly([(430,943),(464,861),(519,806),(621,749),(634,750),(580,800),(547,846),(494,893),(455,942),(448,966)]),poly([(475,982),(519,878),(570,815),(700,749),(708,750),(663,792),(627,839),(581,887),(547,941),(537,998),(516,980)]),poly([(557,979),(599,889),(654,828),(747,776),(750,780),(713,833),(684,882),(638,934),(596,998),(587,1003)]))),20,3,12))
# 15 cream star and red central shape on blue. no perimeter border
roi15=poly([(800,751),(853,773),(896,796),(918,766),(935,749),(954,798),(983,775),(996,752),(990,793),(1041,752),(1030,784),(1075,774),(1108,793),(1095,815),(1074,843),(1108,875),(1119,922),(1116,971),(1083,960),(1035,946),(993,984),(973,994),(946,949),(926,993),(898,993),(900,953),(850,978),(813,979),(822,940),(842,912),(804,881),(790,855)])
# wider region includes longest tips
roi15=poly([(802,751),(878,787),(910,811),(935,750),(955,799),(988,760),(983,810),(1042,752),(1024,801),(1122,793),(1065,837),(1010,853),(1110,876),(1061,901),(1122,970),(1048,944),(994,912),(975,974),(945,940),(926,997),(910,948),(856,979),(875,934),(809,967),(855,907),(794,862),(866,847),(829,813)])
M.append(clean(pix(cream|red,roi15),18,3,15))
# 16 droplet retain red interior as paint, outer cream boundary manual trace
M.append(poly([(1336,756),(1357,803),(1376,848),(1395,890),(1406,925),(1404,942),(1395,958),(1380,970),(1361,977),(1340,979),(1320,974),(1300,965),(1286,950),(1276,930),(1271,913),(1276,892),(1290,859),(1307,820),(1321,782)]))

root=Path('/mnt/data/BB-P01-peinture-detourage');proof=root/'_bmad-output/test-artifacts/teams/banners';proof.mkdir(parents=True,exist_ok=True)
names=['Ballon ovale','Ballon ailé','Ballon clouté','Coupe','Casque','Poing','Haches croisées','Bouclier','Crâne','Crâne et ballon','Os croisés','Mâchoire','Œil furieux','Trace de griffe','Impact de choc','Goutte de sang']
# keep source RGB in retained pixels, no recolor. slight antialias at edge only
out=[];report=[]
for i,m in enumerate(M):
 m=cv2.GaussianBlur(m,(3,3),.40);m[m<5]=0;m[m>250]=255
 ys,xs=np.where(m>0);box=(max(0,int(xs.min())-3),max(0,int(ys.min())-3),min(W,int(xs.max())+4),min(H,int(ys.max())+4))
 x0,y0,x1,y1=box;im=Image.fromarray(np.dstack([a,m])[y0:y1,x0:x1]); folder=root/f'assets/teams/banners/emblems/e{i+1:03}';folder.mkdir(parents=True,exist_ok=True)
 Image.fromarray(a[y0:y1,x0:x1]).save(folder/'source.png');im.save(folder/'cutout.png');out.append(im)
 report.append({'id':f'E{i+1:03}','label':names[i],'source_bbox':box,'size':im.size,'nonzero_alpha':int((m>0).sum()),'method':'mask on source pixels','status':'candidate'})
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,18);ft=ImageFont.truetype(font,24)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1400,1120),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P01 | Détourage des 16 emblèmes peints',font=ft,fill=fg)
 for i,im in enumerate(out):
  x=(i%4)*350;y=52+(i//4)*265;thumb=im.copy();thumb.thumbnail((310,225),Image.Resampling.LANCZOS);page.paste(thumb,(x+(350-thumb.width)//2,y+(225-thumb.height)//2),thumb);d.text((x+175,y+240),f'E{i+1:03} · {names[i]}',font=f,fill=fg,anchor='mt')
 page.save(proof/f'p01-{mode}.jpg',quality=95,subsampling=0)
(proof/'rapport-p01.json').write_text(json.dumps({'source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'status':'candidate','results':report},ensure_ascii=False,indent=2))
print('created',len(out))
