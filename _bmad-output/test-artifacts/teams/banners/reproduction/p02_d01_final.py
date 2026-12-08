from pathlib import Path
import cv2,numpy as np,json,hashlib,zipfile
from PIL import Image,ImageDraw,ImageFont
src=Path('/mnt/data/a_detailed_illustration_of_a_4x4_grid_panel_of_med.png'); a=np.array(Image.open(src).convert('RGB')); H,W=a.shape[:2]; assert (W,H)==(1536,1024)
r,g,b=a.astype(np.float32).transpose(2,0,1)
cream=(r>100)&(g>65)&(g>r*.56)&(r>b+22)&(g>b+7)
red=(r>g*1.63)&(r>b*1.43)&(r>55)
dark=(r<115)&(g<95)&(b<70)&(r>g*.95)&(g>b*.95)
warm=(r>b+7)&(g>b*.98)&(r>g*.95)
def poly(p):
 m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(p,np.int32)],255);return m
def rect(x,y,X,Y):return poly([(x,y),(X,y),(X,Y),(x,Y)])
def pix(c,m):return np.where(c&(m>0),255,0).astype(np.uint8)
def union(*m):return np.maximum.reduce(m)
def clean(m,area=18,close=3,holes=30):
 if close:m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(close,close)))
 n,l,s,_=cv2.connectedComponentsWithStats(m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]>=area,255,0);m=lut[l]
 if holes:
  n,l,s,_=cv2.connectedComponentsWithStats(255-m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]<=holes,255,0);m=np.maximum(m,lut[l])
 return m
M=[]
# Crown: preserve individual jewels as contrasting paint on crown; trim outside via close mask.
crown=poly([(58,87),(93,110),(113,134),(125,119),(129,77),(152,101),(140,114),(155,137),(180,135),(198,113),(207,45),(225,76),(232,88),(218,100),(231,128),(254,137),(276,124),(284,82),(297,75),(305,104),(294,117),(307,139),(329,126),(366,82),(354,126),(338,165),(326,217),(305,222),(268,216),(230,211),(185,211),(145,217),(99,225),(98,196),(88,164),(77,129)])
M.append(clean(pix(cream,crown),14,3,200))
# crown+laurels: retain openings between leaves
M.append(clean(pix(cream,poly([(413,166),(416,104),(428,59),(489,36),(499,41),(491,84),(509,83),(548,105),(572,55),(598,66),(611,107),(642,77),(668,93),(673,125),(681,91),(675,36),(711,50),(737,85),(752,129),(757,175),(735,211),(697,237),(646,242),(608,235),(575,239),(544,240),(509,233),(478,239),(441,215)])),12,3,25))
# sword and red burst, retain original sword pixels, no canvas between rays
sword=poly([(943,26),(953,16),(970,13),(986,19),(992,34),(986,46),(982,49),(985,87),(1016,89),(1025,96),(1024,106),(1018,114),(985,113),(984,200),(979,226),(970,249),(961,251),(949,224),(947,198),(947,113),(919,113),(908,108),(906,99),(913,90),(950,87),(953,48),(944,42)])
M.append(union(sword,clean(pix(red,rect(794,22,1130,253)),16,3,12)))
# crossed blades: light pixels plus small shadow details within shape
M.append(clean(pix(cream,rect(1196,27,1477,249)),13,3,55))
# hammer and sparks: warm values on blue, restrict polygon away from seams
hammer=poly([(133,323),(169,269),(186,267),(211,278),(228,273),(257,288),(251,299),(291,319),(324,346),(315,365),(282,419),(256,414),(222,395),(204,420),(168,475),(150,487),(133,483),(113,463),(120,448),(172,377),(149,363),(134,349)])
M.append(union(hammer,clean(pix(cream,union(rect(46,283,133,424),rect(212,419,316,483))),15,3,15)))
# spear and red ring. ring internal cloth excluded.
spear=poly([(454,490),(490,452),(549,399),(571,379),(577,354),(704,272),(637,390),(613,385),(597,417),(575,417),(485,494)])
M.append(union(spear,clean(pix(red,rect(419,261,741,500)),14,3,22)))
# arrows; keep dark strokes as tiny holes only
M.append(clean(pix(cream,poly([(812,357),(855,384),(864,294),(896,309),(915,335),(939,325),(970,270),(1000,321),(1022,331),(1080,290),(1071,377),(1119,356),(1092,407),(1043,450),(1014,471),(984,483),(966,491),(941,472),(911,472),(871,445),(842,403)])),12,3,38))
M.append(clean(pix(cream,rect(1214,272,1442,489)),12,3,25))
# chain: dark outline and light painted band traced around perimeter, holes through links explicitly removed
chain1=poly([(39,688),(46,672),(63,659),(60,644),(66,631),(87,615),(133,597),(149,598),(171,608),(185,621),(200,635),(189,648),(191,661),(179,677),(152,694),(118,709),(99,708),(91,699),(72,710),(56,710),(43,703)])
chain2=poly([(212,563),(220,546),(242,533),(294,512),(312,513),(329,521),(339,532),(350,534),(365,545),(370,560),(362,573),(346,580),(347,592),(337,607),(301,625),(275,630),(255,622),(246,611),(235,611),(220,596)])
ch=union(chain1,chain2); 
for pts in [[(85,644),(103,633),(134,620),(151,619),(160,625),(140,636),(118,645),(104,650),(95,657)],[(105,685),(135,670),(151,665),(158,657),(171,652),(175,659),(159,673),(130,687),(116,691)],[(244,557),(270,542),(295,533),(307,533),(316,540),(304,548),(275,559),(255,570),(244,576)],[(272,606),(288,593),(307,586),(328,574),(333,582),(325,593),(301,608),(283,614)]]:
 ch[poly(pts)>0]=0
M.append(union(ch,clean(pix(red,rect(50,508,341,731)),12,3,12),clean(pix(dark,rect(164,563,234,674)),15,3,10)))
# lightning
M.append(clean(pix(cream,rect(410,512,739,727)),12,3,22))
# flames: cream foreground; red field shows between flame lobes
M.append(clean(pix(cream,poly([(817,677),(828,620),(846,600),(853,551),(883,557),(896,542),(920,511),(946,515),(963,505),(985,501),(996,533),(1007,562),(1026,543),(1048,573),(1061,594),(1075,612),(1100,638),(1105,676),(1089,703),(1057,719),(1009,729),(957,727),(906,727),(866,718),(838,699)])),14,3,18))
# helmet mask, include black details within metal face, exclude outside blue
helmet=poly([(1196,626),(1237,614),(1254,580),(1208,546),(1267,560),(1290,536),(1323,516),(1343,505),(1366,510),(1405,533),(1428,558),(1470,538),(1439,581),(1446,611),(1485,628),(1441,634),(1421,656),(1450,688),(1407,671),(1396,705),(1365,725),(1361,670),(1342,656),(1323,678),(1324,727),(1280,704),(1271,673),(1234,688),(1251,655),(1236,635)])
M.append(clean(pix(cream|dark,helmet),12,3,95))
# bull skull: paint inside silhouette including dark eyes, red stripe
bull=poly([(46,797),(52,774),(70,755),(97,744),(112,742),(99,759),(84,780),(88,798),(104,807),(139,805),(158,792),(181,780),(200,782),(225,778),(246,786),(275,800),(302,807),(318,799),(325,783),(321,765),(302,742),(323,741),(344,752),(357,771),(363,793),(359,816),(343,836),(317,846),(285,844),(293,857),(320,881),(293,880),(264,862),(258,884),(248,903),(239,920),(247,945),(233,969),(218,990),(205,982),(193,991),(180,975),(166,950),(172,928),(154,900),(141,872),(113,880),(87,882),(116,856),(127,846),(100,847),(74,841),(56,826)])
M.append(clean(pix(cream|dark|red,bull),13,3,100))
# wolf: cream/dark and red marks on blue
M.append(clean(pix(cream|red|dark,poly([(415,916),(420,868),(445,826),(423,815),(479,804),(467,779),(456,751),(505,764),(555,778),(578,773),(599,759),(632,750),(675,738),(733,740),(712,768),(731,785),(705,799),(715,817),(711,850),(703,876),(681,898),(665,912),(649,906),(604,948),(549,985),(553,955),(512,981),(518,955),(463,982),(476,950),(426,969),(443,926)])),17,3,50))
# dragon: outer silhouette traced; color boundaries retained, empty mouth opening retained by polygon indentation
D=poly([(786,861),(789,840),(805,817),(822,805),(815,827),(846,798),(858,776),(890,753),(879,778),(904,757),(915,745),(904,779),(941,750),(971,738),(958,759),(993,741),(1036,741),(1060,747),(1076,750),(1044,756),(1016,768),(1066,766),(1110,793),(1083,790),(1047,790),(1085,817),(1127,859),(1093,844),(1067,842),(1111,884),(1122,911),(1096,890),(1072,883),(1091,918),(1081,956),(1056,992),(1047,955),(1031,933),(1014,955),(978,979),(918,989),(952,958),(974,926),(974,900),(957,881),(938,873),(918,875),(920,900),(910,917),(894,926),(880,913),(878,930),(858,932),(870,950),(888,975),(867,980),(850,962),(838,936),(835,910),(850,891),(839,874),(831,887),(819,871),(811,888),(805,900),(793,888)])
M.append(D)
# claws on purple: retain red pigment and ivory cuts
M.append(clean(pix(cream|red,poly([(1172,897),(1210,837),(1256,789),(1308,756),(1361,742),(1343,762),(1400,753),(1471,746),(1435,776),(1487,775),(1451,801),(1487,821),(1473,846),(1477,881),(1455,913),(1420,954),(1380,989),(1351,996),(1342,970),(1310,991),(1294,989),(1297,966),(1263,991),(1248,987),(1257,948),(1216,987),(1200,982),(1216,928),(1177,947),(1169,934)])),12,3,20))
# Refine masks after visual review: remove detached canvas flecks and purple ground.
def largest(m,nkeep=1):
 n,l,st,_=cv2.connectedComponentsWithStats(m,8); inds=np.argsort(st[1:,4])[-nkeep:]+1; return np.where(np.isin(l,inds),255,0).astype(np.uint8)
redstrong=(r>g*1.65)&(r>b*1.65)&(r-g>34)&(r>65)
M[2]=union(sword,largest(clean(pix(redstrong,rect(794,22,1130,253)),22,3,14)))
M[3]=clean(M[3],75,3,40)
M[5]=union(spear,largest(clean(pix(redstrong,rect(419,261,741,500)),20,3,15)))
M[7]=largest(M[7])
# restrict rays to their actual fan footprint, discard seam fragments
rayroi=poly([(55,526),(107,549),(116,512),(164,551),(158,508),(192,548),(208,510),(225,519),(214,560),(212,590),(237,633),(281,641),(338,676),(290,678),(280,706),(244,681),(237,727),(216,692),(185,726),(186,675),(154,660),(100,635),(66,591),(102,581)])
M[8]=union(ch,clean(pix(redstrong,rayroi),18,3,10),clean(pix(dark,rect(164,563,234,674)),15,3,10))
M[9]=clean(M[9],95,3,22)
# Preserve red flame strokes inside traced overall flame shape without painting entire background.
# For claw marks use strong red rather than the weak chroma of the purple canvas.
clawsroi=poly([(1172,897),(1210,837),(1256,789),(1308,756),(1361,742),(1343,762),(1400,753),(1471,746),(1435,776),(1487,775),(1451,801),(1487,821),(1473,846),(1477,881),(1455,913),(1420,954),(1380,989),(1351,996),(1342,970),(1310,991),(1294,989),(1297,966),(1263,991),(1248,987),(1257,948),(1216,987),(1200,982),(1216,928),(1177,947),(1169,934)])
M[15]=clean(pix(cream|redstrong,clawsroi),30,3,20)
# Retain colored crown diamonds within band, including small dark painted details.
M[0]=union(M[0],poly([(96,170),(132,158),(180,148),(225,148),(274,157),(328,169),(325,193),(276,183),(229,178),(182,180),(136,188),(101,200)]))
# Restore both sides of the burst/ring (separated by the weapon), while rejecting small specks.
M[2]=union(sword,clean(pix(redstrong,rect(794,22,1130,253)),220,3,14))
M[5]=union(spear,clean(pix(redstrong,rect(419,261,741,500)),180,3,15))
M[4]=union(clean(pix(warm|cream,hammer),12,3,65),clean(pix(cream,union(rect(46,283,133,424),rect(212,419,316,483))),15,3,15))
# Trace the original dragon in the enlarged inspection crop (2x). Concavities are actual open space.
outline=[(30,257),(40,231),(60,205),(94,180),(111,166),(101,184),(130,176),(150,157),(172,126),(167,147),(217,111),(275,62),(262,96),(320,57),(393,10),(377,45),(351,75),(405,53),(462,35),(502,24),(554,18),(581,24),(616,44),(568,46),(524,56),(483,79),(528,70),(578,78),(626,94),(669,111),(695,126),(646,119),(601,121),(554,138),(596,150),(639,175),(679,211),(711,264),(679,247),(645,238),(608,231),(632,254),(657,302),(682,387),(657,367),(625,348),(600,343),(606,380),(604,415),(592,463),(570,530),(553,493),(536,468),(512,447),(490,432),(454,464),(421,483),(379,502),(339,515),(284,522),(317,492),(340,450),(347,419),(346,390),(331,368),(308,370),(278,385),(250,405),(226,435),(209,467),(204,517),(180,499),(157,477),(142,449),(132,418),(127,381),(143,400),(159,415),(172,421),(169,391),(170,346),(189,374),(203,375),(208,358),(206,329),(220,348),(235,346),(252,322),(268,294),(277,271),(264,240),(247,246),(229,252),(212,251),(223,292),(229,319),(205,306),(187,294),(194,333),(181,323),(162,299),(143,277),(143,302),(142,335),(122,325),(101,295),(83,317),(76,352),(53,332),(39,305),(30,280)]
M[14]=poly([(770+int(x/2),730+int(y/2)) for x,y in outline])
# More selective red for claws to suppress purple fragments.
M[15]=clean(pix(cream|((r>g*1.72)&(r>b*2.0)&(r-g>47)&(r>70)),clawsroi),50,3,20)
M[2]=largest(M[2])
M[5]=largest(M[5])
M[6]=clean(M[6],120,3,38)
assert len(M)==16
root=Path('/mnt/data/BB-P02-peinture-detourage-verifie');proof=root/'_bmad-output/test-artifacts/teams/banners';proof.mkdir(parents=True,exist_ok=True)
names=['Couronne','Couronne et lauriers','Épée','Épées croisées','Marteau de guerre','Lance','Flèches','Rune de guerre','Chaîne brisée','Éclair','Flamme','Masque brutal','Tête de taureau','Tête de loup','Tête de dragon','Griffes croisées']
ims=[];results=[]
for i,m in enumerate(M):
 m=cv2.GaussianBlur(m,(3,3),.42);m[m<5]=0;m[m>250]=255
 ys,xs=np.where(m>0);x,y,X,Y=max(0,xs.min()-4),max(0,ys.min()-4),min(W,xs.max()+5),min(H,ys.max()+5); box=list(map(int,[x,y,X,Y]));rgb=a[y:Y,x:X]; alpha=m[y:Y,x:X];im=Image.fromarray(np.dstack([rgb,alpha]));folder=root/f'assets/teams/banners/emblems/e{i+17:03}';folder.mkdir(parents=True,exist_ok=True);Image.fromarray(rgb).save(folder/'source.png');im.save(folder/'cutout.png');assert np.array_equal(np.array(Image.open(folder/'cutout.png'))[:,:,:3],rgb);assert alpha.min()==0 and alpha.max()==255;ims.append(im);results.append({'id':f'E{i+17:03}','label':names[i],'source_bbox':box,'size':im.size,'rgb_exact':True,'alpha_coverage':round(float((alpha>0).mean()),4)})
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,18);ft=ImageFont.truetype(font,24)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1400,1120),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P02 | Détourage des 16 emblèmes peints',font=ft,fill=fg)
 for i,im in enumerate(ims):
  x=(i%4)*350;y=52+(i//4)*265;thumb=im.copy();thumb.thumbnail((310,225),Image.Resampling.LANCZOS);page.paste(thumb,(x+(350-thumb.width)//2,y+(225-thumb.height)//2),thumb);d.text((x+175,y+240),f'E{i+17:03} · {names[i]}',font=f,fill=fg,anchor='mt')
 page.save(proof/f'p02-{mode}.jpg',quality=95,subsampling=0)
(proof/'rapport-p02.json').write_text(json.dumps({'source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'status':'candidate','method':'localized color masks and manually traced alpha, unmodified RGB','results':results},ensure_ascii=False,indent=2))
z=Path('/mnt/data/BB-P02-emblemes-peints-D01-verifie.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(root.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(root))
with zipfile.ZipFile(z) as zz:assert zz.testzip() is None
print(z,z.stat().st_size)
