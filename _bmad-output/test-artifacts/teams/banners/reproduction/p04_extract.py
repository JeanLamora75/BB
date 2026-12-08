from pathlib import Path
import cv2,numpy as np,json,hashlib,zipfile
from PIL import Image,ImageDraw,ImageFont
src=Path('/mnt/data/BB-P04-peinture-candidat.png'); a=np.array(Image.open(src).convert('RGB')); H,W=a.shape[:2]; print(W,H)
r,g,b=a.astype(np.float32).transpose(2,0,1)
cream=(r>105)&(g>65)&(g>r*.56)&(r>b+22)&(g>b+8)
red=(r>g*1.52)&(r>b*1.47)&(r-g>34)&(r>65)
dark=(r<115)&(g<100)&(b<86)&(r>=g*.96)&(g>=b*.95)
def poly(p):
 m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.rint(np.array(p)*[W/1648,H/928]).astype(np.int32)],255);return m
def rect(x,y,X,Y):return poly([(x,y),(X,y),(X,Y),(x,Y)])
def pix(c,m):return np.where(c&(m>0),255,0).astype(np.uint8)
def clean(m,area=40,close=3,holes=55):
 if close:m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(close,close)))
 n,l,s,_=cv2.connectedComponentsWithStats(m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]>=area,255,0);m=lut[l]
 if holes:
  n,l,s,_=cv2.connectedComponentsWithStats(255-m,8);lut=np.zeros(n,np.uint8);lut[1:]=np.where(s[1:,4]<=holes,255,0);m=np.maximum(m,lut[l])
 return m
def top(m,k=1):
 n,l,s,_=cv2.connectedComponentsWithStats(m,8); ids=np.argsort(s[1:,4])[-k:]+1; return np.where(np.isin(l,ids),255,0).astype(np.uint8)
def outer(m):
 c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);o=np.zeros_like(m);cv2.drawContours(o,c,-1,255,-1);return o
def col(c,roi,area=45,holes=65):return clean(pix(c,roi),area,3,holes)
M=[]
# triskell
M.append(top(col(cream,rect(34,90,328,395),90,130)))
# ermine, 3 separate ornaments and tail
M.append(col(cream,rect(399,65,601,434),150,65))
# fleur de lys
M.append(col(cream,rect(675,62,964,433),130,130))
# lion, actual corrected source on beige. limit to local shape, use dark outlines and enclosed pigment.
roi=poly([(994,190),(1010,165),(1040,155),(1070,141),(1086,145),(1115,155),(1127,141),(1150,123),(1200,119),(1250,112),(1276,137),(1290,167),(1294,208),(1280,233),(1271,242),(1290,269),(1298,301),(1295,334),(1284,367),(1254,378),(1221,372),(1200,350),(1188,362),(1150,371),(1120,360),(1094,388),(1066,386),(1043,378),(1024,383),(995,361),(992,326),(1008,303),(1025,285),(1025,263),(995,246)])
# Trace existing outline from enlarged crop, without altering original RGB.
def localpoly(points):return poly([(985+x/2,105+y/2) for x,y in points])
ml=localpoly([(23,135),(65,126),(82,102),(115,104),(130,82),(157,79),(162,107),(185,103),(205,88),(235,91),(243,110),(278,115),(285,142),(263,152),(284,167),(289,199),(310,231),(318,246),(360,240),(415,232),(465,226),(495,235),(530,248),(563,249),(584,230),(581,205),(563,184),(534,177),(495,180),(451,190),(402,205),(359,211),(326,199),(303,174),(301,146),(310,115),(333,93),(350,78),(378,64),(385,48),(408,67),(440,52),(465,49),(488,69),(498,49),(516,65),(520,93),(541,55),(550,73),(550,100),(533,127),(505,145),(471,144),(445,131),(437,145),(419,133),(405,122),(401,139),(376,124),(355,130),(337,148),(335,165),(352,179),(378,180),(428,161),(485,145),(532,148),(567,157),(598,180),(611,213),(610,251),(590,277),(561,294),(531,297),(548,340),(579,345),(597,350),(602,384),(611,428),(625,458),(618,489),(603,516),(578,535),(566,520),(547,538),(527,529),(506,532),(487,518),(475,498),(481,470),(504,456),(537,456),(549,435),(536,404),(508,401),(475,412),(454,398),(444,382),(445,408),(463,426),(459,454),(440,478),(429,509),(405,522),(386,520),(370,538),(352,523),(328,532),(304,516),(294,493),(301,469),(317,455),(341,453),(349,435),(335,412),(332,389),(345,369),(359,353),(324,371),(288,388),(281,412),(287,448),(287,486),(270,520),(241,542),(218,539),(206,553),(188,551),(177,537),(158,535),(145,516),(148,495),(163,478),(192,468),(217,468),(218,440),(203,421),(184,431),(154,457),(135,484),(110,507),(87,509),(71,520),(49,515),(34,498),(22,480),(25,454),(40,430),(62,419),(82,430),(104,423),(126,396),(147,365),(135,349),(111,359),(94,351),(91,316),(112,278),(86,280),(59,266),(53,240),(39,229),(25,209),(23,184),(40,183),(51,195),(68,196),(88,187),(96,169),(77,166),(63,178),(45,166)])
# Local outline uses only original pixels. Remove stray light fabric along uncertain edges by retaining paint close to dark ink.
M.append(ml)
# rearing horse
M.append(top(col(cream,rect(1325,63,1620,429),100,140)))
# triple ray, keep three arcs and center separated
M.append(col(cream,rect(29,502,330,820),85,130))
# bear paw red pigments including three claw strokes, on linen
M.append(col(red,rect(350,480,648,853),130,100))
# bear head, preserve cream silhouette and interior open mouth / fur lines
M.append(top(col(cream,rect(664,522,960,846),100,100)))
# skull + cubitus. keep separate components.
M.append(col(cream,rect(993,490,1286,845),75,100))
# calligraphy and circle, avoid edge cloth by tight crop
M.append(col(cream,rect(1316,484,1626,854),80,70))
# Remove edge-connected residue outside the actual paw and skull motifs.
M[6][rect(348,480,412,542)>0]=0
M[6][rect(412,480,466,497)>0]=0
M[6][rect(634,805,650,855)>0]=0
M[6][rect(635,625,650,675)>0]=0
M[6]=clean(M[6],180,0,0)
M[8][rect(990,487,1045,607)>0]=0
M[8][rect(1235,487,1288,610)>0]=0
M[9]=clean(M[9],300,0,0)
names=['Triskell','Hermine bretonne','Fleur de lys','Lion marchant','Cheval cabré','Triple rayon de paix','Patte d’ours','Tête d’ours hurlant','Crâne et cubitus','Rond calligraphique asiatique']
root=Path('/mnt/data/BB-P04-peinture-detourage-D01');proof=root/'_bmad-output/test-artifacts/teams/banners';proof.mkdir(parents=True,exist_ok=True)
ims=[];results=[]
for i,m in enumerate(M):
 m=cv2.GaussianBlur(m,(3,3),.42);m[m<5]=0;m[m>250]=255
 ys,xs=np.where(m>0);x,y,X,Y=max(0,xs.min()-4),max(0,ys.min()-4),min(W,xs.max()+5),min(H,ys.max()+5); box=list(map(int,[x,y,X,Y]));rgb=a[y:Y,x:X]; alpha=m[y:Y,x:X];im=Image.fromarray(np.dstack([rgb,alpha]));folder=root/f'assets/teams/banners/emblems/e{i+49:03}';folder.mkdir(parents=True,exist_ok=True);Image.fromarray(rgb).save(folder/'source.png');im.save(folder/'cutout.png');assert np.array_equal(np.array(Image.open(folder/'cutout.png'))[:,:,:3],rgb);assert alpha.min()==0 and alpha.max()==255;ims.append(im);results.append({'id':f'E{i+49:03}','label':names[i],'source_bbox':box,'size':im.size,'rgb_exact':True,'alpha_coverage':round(float((alpha>0).mean()),4)})
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';f=ImageFont.truetype(font,18);ft=ImageFont.truetype(font,25)
for mode,bg,fg in [('clair',(230,228,219),(30,28,25)),('sombre',(35,38,43),(235,233,225))]:
 page=Image.new('RGB',(1600,790),bg);d=ImageDraw.Draw(page);d.text((20,13),'BB — P04-D01 | Détourage des 10 emblèmes peints',font=ft,fill=fg)
 for i,im in enumerate(ims):
  x=(i%5)*320;y=52+(i//5)*360;thumb=im.copy();thumb.thumbnail((285,305),Image.Resampling.LANCZOS);page.paste(thumb,(x+(320-thumb.width)//2,y+(305-thumb.height)//2),thumb);d.text((x+160,y+320),f'E{i+49:03} · {names[i] if i!=9 else "Sceau asiatique"}',font=f,fill=fg,anchor='mt')
 page.save(proof/f'p04-{mode}.jpg',quality=95,subsampling=0)
(proof/'rapport-p04-d01.json').write_text(json.dumps({'source':src.name,'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),'status':'candidate','method':'localized color masks and manual alpha boundaries, unmodified RGB','source_choice':'P04 corrected candidate, including original walking lion; no re-generation','results':results},ensure_ascii=False,indent=2))
z=Path('/mnt/data/BB-P04-emblemes-peints-D01.zip')
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zz:
 for p in sorted(root.rglob('*')):
  if p.is_file():zz.write(p,p.relative_to(root))
with zipfile.ZipFile(z) as zz:assert zz.testzip() is None
print(z,z.stat().st_size)
