from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, cv2, shutil, hashlib, json
r=Path(__file__).parent;p=r/'sources'; old=r/'anciens'
base=Image.open(p/'base.png').convert('RGBA'); Y,X=np.mgrid[:512,:512]
def smooth(v):
 v=np.clip(v,0,1);return v*v*(3-2*v)
names=['rase','03-jours','courte','complete','longue','tressee','bouc','moustache-fine','moustache-classique','moustache-epaisse','favoris-courts','favoris-longs','barbe-moustache-entretien','barbe-moustache-epaisse']
styles={};
for n in names[1:12]:
 a=np.array(Image.open(old/(n+'.png')).convert('RGBA')); dx=np.zeros_like(X,dtype=np.float32);dy=dx.copy()
 if n.startswith('favoris'):
  # lift the attachment to the temple; retain lower tips and bring them toward facial contour
  dy=(13*smooth((283-Y)/60)).astype('float32');dx=(np.sign(256-X)*3).astype('float32')
 elif n in ('longue','tressee','complete'):
  # lower medial cheek/mouth boundary, keeping sideburn attachment fixed
  dy=(-8*smooth((66-abs(X-256))/40)*smooth((Y-228)/12)*smooth((302-Y)/30)).astype('float32')
  dx=(np.sign(X-256)*5*smooth((330-Y)/65)).astype('float32')
 elif n.startswith('moustache'):
  dy[:]=2
 elif n in ('courte','03-jours'):
  dx=(np.sign(X-256)*2*smooth((310-Y)/65)).astype('float32')
 # resample premultiplied RGBA to prevent black fringes
 f=a.astype('float32')/255;f[:,:,:3]*=f[:,:,3:4];f=cv2.remap(f,X.astype('float32')+dx,Y.astype('float32')+dy,cv2.INTER_LINEAR);f[:,:,:3]/=np.maximum(f[:,:,3:4],1e-8)
 al=f[:,:,3];
 if n.startswith('favoris'):
  al*=smooth((Y-204)/6);al*=smooth((abs(X-256)-43)/5)
 if n in ('longue','tressee','complete','courte','03-jours'):
  # leave upper lip and cheeks above natural beard line free
  line=252-21*smooth((abs(X-256)-23)/35);al*=smooth((Y-line)/5)
 # preserve lip and nostril centers, without using entire rectangular skin patches
 al*=smooth((((X-256)/29)**2+((Y-264)/6)**2-1)/.4)*smooth((((X-257)/17)**2+((Y-240)/5)**2-1)/.5)
 f[:,:,3]=al; a=np.round(np.clip(f,0,1)*255).astype('uint8');a[a[:,:,3]==0]=0;styles[n]=Image.fromarray(a)
for n,b,m in [('barbe-moustache-entretien','courte','moustache-fine'),('barbe-moustache-epaisse','longue','moustache-epaisse')]:
 styles[n]=styles[b].copy();styles[n].alpha_composite(styles[m])
for n,im in styles.items():im.save(r/(n+'.png'))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
for v in (1,2):
 face=base.copy()
 for k in ['nez','bouche','yeux','sourcils']:face.alpha_composite(Image.open(p/f'{v:02d}-{k}.png').convert('RGBA'))
 face.alpha_composite(Image.open(p/f'{v:02d}-armure-rouge.png').convert('RGBA'));face.alpha_composite(Image.open(p/'human-male-hair-0009.png').convert('RGBA'))
 sheet=Image.new('RGB',(4*320,4*348),'#e5dfd6');d=ImageDraw.Draw(sheet)
 for i,n in enumerate(names):
  out=face.copy()
  if n!='rase':out.alpha_composite(styles[n])
  out.save(r/f'portrait-{v}-{n}.png');im=out.resize((320,320),Image.Resampling.LANCZOS);xx=i%4*320;yy=i//4*348;sheet.paste(im,(xx,yy),im);d.text((xx+8,yy+322),n,fill='#222',font=font)
 sheet.save(r/f'assemblages-{v}.png')
assert all(im.size==(512,512) for im in styles.values())
print(hashlib.sha256(base.tobytes()).hexdigest(),len(styles))
