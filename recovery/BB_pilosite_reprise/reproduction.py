from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageFont
import numpy as np, shutil, json
r=Path(__file__).parent; p=r/'sources'; orig=r/'anciens'
base=Image.open(p/'base.png').convert('RGBA'); source=Image.open(p/'planche.png').convert('RGB')
y,x=np.mgrid[:512,:512]; names=['03-jours','courte','complete','longue','tressee','bouc','moustache-fine','moustache-classique','moustache-epaisse','favoris-courts','favoris-longs','barbe-moustache-entretien','barbe-moustache-epaisse']
def smooth(t):
 t=np.clip(t,0,1);return t*t*(3-2*t)
def place(im,scale,cx,cy,tx,ty):
 im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS); o=Image.new('RGBA',(512,512));o.alpha_composite(im,(round(tx-cx*scale),round(ty-cy*scale)));return o
# New moustaches: extract full silhouettes before protecting lips, not the previously clipped layers.
polys=[[(738,514),(743,508),(752,502),(764,499),(772,502),(779,499),(790,503),(800,508),(807,514),(790,511),(779,511),(772,509),(764,511),(752,512)],[(1017,509),(1030,515),(1043,511),(1054,502),(1066,496),(1073,499),(1080,496),(1094,502),(1107,511),(1118,515),(1128,509),(1120,520),(1109,522),(1094,519),(1073,510),(1053,519),(1039,522),(1026,519)],[(1316,509),(1328,514),(1340,507),(1353,498),(1367,493),(1375,497),(1384,493),(1399,498),(1414,508),(1427,514),(1440,507),(1433,521),(1419,525),(1403,522),(1375,512),(1348,522),(1333,525),(1322,520)]]
styles={};
for j,n in enumerate(names[6:9]):
 m=Image.new('L',source.size);ImageDraw.Draw(m).polygon(polys[j],fill=255);box=m.getbbox(); a=np.asarray(source.crop(box)).astype(float); l=a@np.array([.299,.587,.114]); opacity=np.asarray(m.crop(box).filter(ImageFilter.GaussianBlur(.7)))/255*smooth((170-l)/65); rgba=np.dstack([a,opacity*255]).astype('uint8'); im=Image.fromarray(rgba); sc=[.72,.60,.59][j]; o=place(im,sc,im.width/2,im.height/2,256,250 if j==0 else 249);styles[n]=o
# Individually align existing extracted textures to the actual jaw. Keep long-beard lower volume.
for n in names:
 if n in styles: continue
 if n=='barbe-moustache-entretien': im0=styles['courte'].copy();im0.alpha_composite(styles['moustache-fine']);styles[n]=im0;continue
 if n=='barbe-moustache-epaisse': im0=styles['longue'].copy();im0.alpha_composite(styles['moustache-epaisse']);styles[n]=im0;continue
 im=Image.open(orig/(n+'.png')).convert('RGBA'); box=im.getbbox(); crop=im.crop(box); sc,tx,ty={'03-jours':(.98,256,311),'courte':(.98,256,313),'complete':(.99,256,316),'longue':(.94,256,354),'tressee':(.96,256,367),'bouc':(.82,256,323),'favoris-courts':(1.0,256,272),'favoris-longs':(.98,256,283)}[n]; o=place(crop,sc,crop.width/2,crop.height,tx,ty);a=np.array(o);al=a[:,:,3].astype(float)/255;lum=a[:,:,:3]@np.array([.299,.587,.114]);
 # remove pale skin contamination at the boundaries, retaining the dark ink and hair detail.
 edge=smooth((175-lum)/75);al*=edge
 # progressive attachment to upper jaw; preserve dense central beard.
 if n.startswith('favoris'):al*=smooth((y-216)/7)
 elif n!='bouc':al*=smooth((y-230)/13)
 if n in ['03-jours','courte','complete','favoris-courts','favoris-longs']:
  # silhouette bounds of actual cheek and jaw; short styles cannot protrude over neck.
  left=np.interp(y,[230,260,280,300,312,325],[194,196,199,225,249,256]);right=512-left
  if n=='complete':left-=3;right+=3
  al*=smooth((x-left)/3)*smooth((right-x)/3)
 if n=='bouc':al*=smooth((y-274)/5)
 # stubble: pigment-only, no opaque skin patch
 if n=='03-jours':a[:,:,:3]=np.clip(a[:,:,:3].astype(float)*.65,0,255).astype('uint8');al=np.minimum(al*1.35,.8)
 a[:,:,3]=np.round(al*255).astype('uint8');a[a[:,:,3]==0]=0;styles[n]=Image.fromarray(a)
# apply shared actual mouth and nose protection only to the skin-contact region; do not punch holes in long beards below lips
for n,o in styles.items():
 a=np.array(o);al=a[:,:,3].astype(float)/255
 # absolute exclusion of actual lips and nostrils, with soft transition outside the opening
 lip=((x-256)/29)**2+((y-263)/6)**2; nose=((x-257)/17)**2+((y-240)/5)**2
 al*=smooth((lip-1)/.4)*smooth((nose-1)/.5)
 a[:,:,3]=np.round(al*255).astype('uint8');a[a[:,:,3]==0]=0;styles[n]=Image.fromarray(a);styles[n].save(r/(n+'.png'))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
for v in [1,2]:
 face=base.copy()
 for k in ['nez','bouche','yeux','sourcils']:face.alpha_composite(Image.open(p/f'{v:02d}-{k}.png').convert('RGBA'))
 face.alpha_composite(Image.open(p/f'{v:02d}-armure-rouge.png').convert('RGBA'));face.alpha_composite(Image.open(p/'human-male-hair-0009.png').convert('RGBA'))
 sheet=Image.new('RGB',(4*320,4*348),'#e5dfd6');d=ImageDraw.Draw(sheet)
 for i,n in enumerate(['rase']+names):
  out=face.copy();
  if n!='rase':out.alpha_composite(styles[n])
  out.save(r/f'portrait-{v}-{n}.png');im=out.resize((320,320),Image.Resampling.LANCZOS);xx=i%4*320;yy=i//4*348;sheet.paste(im,(xx,yy),im);d.text((xx+8,yy+322),n,fill='#222',font=font)
 sheet.save(r/f'assemblages-{v}.png')
