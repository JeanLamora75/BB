from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from pathlib import Path
import shutil,zipfile
r=Path(__file__).parent;s=r/'sources';s.mkdir(exist_ok=True)
# source coordinates measured on the three cropped strips, not on a regenerated portrait
spec=[('03-jours',1,470,102,[(414,18),(427,48),(450,65),(470,72),(491,65),(514,45),(526,18),(527,59),(512,85),(470,108),(433,91),(414,65)]),('courte',1,772,105,[(714,16),(726,48),(750,67),(772,76),(795,67),(818,47),(831,16),(830,64),(810,91),(772,108),(735,91),(715,65)]),('complete',1,1073,112,[(1012,16),(1030,48),(1054,66),(1073,73),(1097,66),(1119,46),(1134,16),(1136,70),(1120,93),(1096,112),(1073,117),(1045,111),(1023,91),(1011,65)]),('longue',1,1375,112,[(1315,16),(1337,45),(1375,62),(1410,44),(1433,15),(1452,76),(1450,114),(1427,145),(1375,161),(1330,148),(1304,115),(1304,78)]),('tressee',2,168,82,[(110,0),(130,25),(168,39),(207,25),(228,0),(239,49),(226,77),(204,98),(202,143),(177,143),(169,116),(160,143),(137,143),(133,99),(111,76),(99,49)]),('bouc',2,470,82,[(443,71),(454,59),(470,53),(486,61),(496,75),(487,96),(470,113),(451,96)]),('moustache-fine',2,772,82,[(738,42),(752,32),(770,28),(791,31),(807,43),(792,40),(771,37),(752,41)]),('moustache-classique',2,1073,82,[(1018,43),(1034,44),(1052,31),(1073,27),(1090,30),(1110,44),(1128,42),(1119,52),(1097,54),(1073,43),(1048,54),(1028,53)]),('moustache-epaisse',2,1375,82,[(1319,42),(1335,41),(1354,27),(1375,23),(1397,26),(1418,42),(1438,42),(1429,55),(1407,57),(1375,44),(1343,57),(1324,53)]),('favoris-courts',3,201,96,[(140,15),(153,29),(160,47),(158,63),(148,60),(141,46)],[(262,15),(249,29),(242,47),(244,63),(254,60),(261,46)]),('favoris-longs',3,582,96,[(518,10),(531,31),(540,50),(543,77),(531,78),(518,65),(512,43)],[(646,10),(634,31),(625,50),(622,77),(634,78),(647,65),(652,43)]),('barbe-moustache-entretien',3,960,106,[(895,10),(909,37),(928,57),(960,66),(990,55),(1010,34),(1025,10),(1023,65),(1007,87),(984,103),(960,108),(934,104),(910,86),(898,66)],[(926,58),(944,50),(960,49),(977,50),(993,59),(977,65),(960,59),(944,65)]),('barbe-moustache-epaisse',3,1341,106,[(1276,9),(1290,37),(1310,53),(1341,60),(1373,51),(1393,32),(1405,9),(1415,68),(1404,104),(1376,135),(1341,148),(1305,135),(1278,104),(1267,69)])]
img=Image.open(s/'planche.png').convert('RGB'); base=Image.open(s/'base.png').convert('RGBA'); layers=[]
for name,row,cx,chin,*polys in spec:
 y0={1:160,2:470,3:750}[row]; strip=img.crop((0,y0,1536,{1:324,2:616,3:918}[row])); mask=Image.new('L',strip.size); d=ImageDraw.Draw(mask)
 for p in polys:d.polygon(p,fill=255)
 a=np.array(strip).astype(float); lum=a@np.array([.299,.587,.114]); opacity=np.array(mask.filter(ImageFilter.GaussianBlur(.8)))/255
 # brown pigment extraction, dense beards keep source texture; exclude bright skin and dark blue backdrop
 pigment=np.clip((190-lum)/95,0,1)*np.clip((a[:,:,0]-a[:,:,2]+8)/28,0,1)
 if name=='03-jours': pigment=np.clip((155-lum)/95,0,.75)*np.clip((a[:,:,0]-a[:,:,2]+8)/28,0,1)
 opacity*=pigment
 rgb=a.copy(); rgba=np.dstack([rgb,opacity*255]).astype('uint8'); im=Image.fromarray(rgba,'RGBA'); box=mask.getbbox(); im=im.crop(box)
 scale=1.03 if row!=3 else .96
 # anchor chin for jaw, upper lip for moustache; goatee starts just below mouth
 if name.startswith('moustache'): anchor=32 if row==2 else 50; target=251; scale=.82 if name=='moustache-fine' else .68
 elif name=='bouc': anchor=65;target=280
 elif name.startswith('favoris'): anchor=15;target=243
 else: anchor=chin;target=313
 im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS); layer=Image.new('RGBA',(512,512));layer.alpha_composite(im,(round(256+(box[0]-cx)*scale),round(target+(box[1]-anchor)*scale)))
 # protect the actual mouth and nose, keep long beards outside silhouette if needed
 arr=np.array(layer); alpha=arr[:,:,3].astype(float)
 for key in ['01-bouche.png','02-bouche.png','01-nez.png','02-nez.png']:
  prot=np.array(Image.open(s/key).getchannel('A'))/255;alpha*=1-prot
 if name in ['03-jours','courte','complete','favoris-courts','favoris-longs']:alpha*=np.array(base.getchannel('A'))/255
 arr[:,:,3]=alpha.astype('uint8');arr[arr[:,:,3]==0]=0;layer=Image.fromarray(arr);layer.save(r/(name+'.png'));layers.append((name,layer))
face=base.copy()
for key in ['nez','bouche','yeux','sourcils']:face.alpha_composite(Image.open(s/f'01-{key}.png').convert('RGBA'))
face.alpha_composite(Image.open(s/'01-armure-rouge.png').convert('RGBA'));face.alpha_composite(Image.open(s/'human-male-hair-0009.png').convert('RGBA'))
from PIL import ImageFont
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
sheet=Image.new('RGB',(4*320,4*348),'#e5dfd6');d=ImageDraw.Draw(sheet)
for i,(name,layer) in enumerate([('rase',Image.new('RGBA',(512,512)))]+layers):
 out=face.copy();out.alpha_composite(layer);out.save(r/f'portrait-{name}.png'); x=i%4*320;y=i//4*348; im=out.resize((320,320),Image.Resampling.LANCZOS);sheet.paste(im,(x,y),im);d.text((x+8,y+322),name,fill='#222222',font=font)
sheet.save(r/'assemblages.png')
