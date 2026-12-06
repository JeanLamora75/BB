from PIL import Image,ImageDraw,ImageFilter,ImageChops,ImageFont
from pathlib import Path
import numpy as np, shutil, hashlib, json, zipfile
D=Path('/mnt/data'); O=D/'barbes_planche_validee'; O.mkdir(exist_ok=True)
source=D/'planche_de_barbes_naines_détaillées.png'; src=Image.open(source).convert('RGBA'); face=Image.open(D/'barbes_reference_final/face-temoin.png').convert('RGBA'); ear=Image.open(D/'barbes_reference_final/ear-protection.png').convert('L')
# Coordinates traced on the 1408x1056 preview; each panel uses its own local origin.
P={
'P06':(0,0,[(246,145),(244,158),(235,169),(221,178),(208,194),(205,204),(191,212),(181,228),(174,243),(162,258),(169,274),(170,296),(180,316),(188,334),(203,346),(217,363),(235,376),(254,390),(277,403),(300,414),(320,424),(350,442),(374,425),(400,415),(425,398),(444,384),(461,367),(478,350),(492,330),(506,308),(521,280),(534,256),(522,240),(506,226),(495,211),(482,204),(472,185),(460,172),(455,147),(447,158),(436,175),(419,184),(407,175),(391,168),(375,165),(350,171),(326,166),(310,165),(294,172),(282,182),(267,172),(256,158)],[(316,197),(329,190),(350,190),(371,191),(385,197),(378,207),(350,211),(326,207)]),
'P07':(704,0,[(247,144),(245,160),(239,174),(241,196),(248,214),(260,231),(276,244),(291,261),(309,285),(323,310),(335,335),(339,353),(337,372),(342,396),(352,435),(365,396),(369,374),(366,353),(375,332),(387,306),(402,281),(420,253),(439,232),(451,216),(461,196),(462,174),(455,156),(451,145),(442,164),(433,177),(417,183),(399,171),(381,166),(352,171),(327,166),(309,170),(294,182),(280,174),(265,159)],[(319,195),(333,189),(352,189),(372,190),(386,198),(377,207),(352,210),(330,207)]),
'P10':(0,528,[(247,143),(244,159),(236,174),(225,185),(211,193),(199,207),(190,219),(184,236),(183,253),(194,273),(212,285),(235,296),(249,298),(263,287),(271,269),(280,246),(290,225),(303,211),(317,202),(332,197),(350,194),(369,198),(382,203),(397,213),(409,230),(420,251),(430,273),(440,289),(453,298),(470,293),(490,282),(508,265),(516,246),(512,227),(500,211),(486,197),(473,185),(463,174),(456,159),(451,145),(442,159),(432,174),(416,183),(400,174),(380,166),(362,166),(350,171),(333,166),(313,166),(295,174),(280,183),(267,173),(257,159)],None),
'P11':(704,528,[(247,143),(244,159),(237,173),(238,194),(243,216),(254,237),(271,255),(292,271),(315,283),(337,290),(352,294),(372,291),(394,283),(416,272),(435,257),(450,239),(460,218),(466,195),(463,174),(456,158),(451,143),(442,159),(433,176),(419,183),(404,174),(386,166),(369,167),(352,171),(333,166),(313,167),(295,175),(280,184),(267,175),(256,159)],[(314,195),(331,189),(352,189),(373,190),(389,197),(380,207),(352,210),(327,207)])}
# Uniform scale, align mouth at y=295. Source coords use preview system; sampling directly from original.
s=0.82; ox=256-351*s; oy=295-200*s
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
def mask(poly):
 m=Image.new('L',(2048,2048)); ImageDraw.Draw(m).polygon([(round((x*s+ox)*4),round((y*s+oy)*4)) for x,y in poly],fill=255);return m.resize((512,512),Image.Resampling.LANCZOS)
results=[]
for id,(cx,cy,outline,hole) in P.items():
 kx=src.width/1408;ky=src.height/1056
 im=src.transform((512,512),Image.Transform.AFFINE,(kx/s,0,(cx-ox/s)*kx,0,ky/s,(cy-oy/s)*ky),Image.Resampling.BICUBIC)
 a=mask(outline)
 if hole:a=ImageChops.multiply(a,ImageChops.invert(mask(hole)))
 a=ImageChops.multiply(a,ImageChops.invert(ear)); im.putalpha(a);im.save(O/f'{id}-layer.png');a.save(O/f'{id}-alpha.png');out=Image.alpha_composite(face,im);out.save(O/f'{id}-assemblage.png');assert np.array_equal(np.array(out)[np.array(a)==0],np.array(face)[np.array(a)==0]);results.append(out)
board=Image.new('RGB',(1024,1080),'#e8e4df');d=ImageDraw.Draw(board)
for i,(id,out) in enumerate(zip(P,results)):
 x=i%2*512;y=i//2*540;board.paste(out,(x,y));d.text((x+12,y+514),id+' — assemblage Pillow',font=font,fill='black')
board.save(D/'nains_barbes_extraction_reelle.png')
shutil.copy(source,O/'source-IA.png');face.save(O/'face-temoin.png');ear.save(O/'ear-protection.png');shutil.copy(__file__,O/'rebuild_beards.py')
with zipfile.ZipFile(D/'nains_barbes_extraction_reelle.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in O.iterdir():z.write(p,p.name)
 z.write(D/'nains_barbes_extraction_reelle.png','planche.png')
