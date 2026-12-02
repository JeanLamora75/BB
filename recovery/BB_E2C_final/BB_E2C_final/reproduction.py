from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, cv2, hashlib,json
R=Path(__file__).parent;S=R/'sources'; C=R/'calques'; P=R/'portraits';C.mkdir(exist_ok=True);P.mkdir(exist_ok=True)
def load(p):return Image.open(p).convert('RGBA')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
base=load(S/'base.png'); names=['Dégradé moderne','Plaqués en arrière','Mi-longs','Queue attachée','Tresses','Dreadlocks']; specs=[('yeux','sourcils-0001','nez-0001','bouche-0001'),('human-male-eyes-0004','sourcils-0002','nez-0002','bouche-0002'),('human-male-eyes-0005','sourcils-0001','nez-0002','bouche-0001'),('human-male-eyes-0006','sourcils-0002','nez-0001','bouche-0002','barbe-0002')]; eye=np.maximum.reduce([np.asarray(load(S/(sp[0]+'.png')))[:,:,3] for sp in specs])>32
Y,X=np.mgrid[:512,:512].astype('float32'); settings={9:(0,0),10:(-8,0),11:(-4,12),12:(-6,0),13:(0,0),14:(-6,8)}
def transform(a,dy,dx):
 b=cv2.warpAffine(a,np.float32([[1,0,0],[0,1,dy]]),(512,512),flags=cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT)
 if dx:
  w=np.exp(-((Y-221)/47)**2)*np.minimum(abs(X-256)/35,1);mx=(X-np.sign(X-256)*dx*w).astype('float32');b=cv2.remap(b,mx,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
 return b
layers=[];records=[]
for i in range(9,15):
 stem=f'human-male-hair-{i:04d}';a=np.array(load(R/'entrees'/f'{stem}.png'));dy,dx=settings[i]; b=transform(a,dy,dx);im=Image.fromarray(b);im.save(C/f'{stem}.png');layers.append(im)
 mask=np.array(Image.open(R/'entrees'/f'{stem}-mask.png').convert('L'));Image.fromarray(np.minimum(transform(mask,dy,dx),b[:,:,3])).save(C/f'{stem}-mask.png')
 before=int((eye&(a[:,:,3]>32)).sum());after=int((eye&(b[:,:,3]>32)).sum());assert after==0
 records.append(dict(id=i,dy=dy,ecartement_local_max=dx,avant=before,apres=after))
def face(sp):
 p=base.copy()
 for n in sp:p.alpha_composite(load(S/(n+'.png')))
 return p
def board(ims,labels,path,cols=3,tile=340,crop=None):
 page=Image.new('RGB',(cols*tile,((len(ims)+cols-1)//cols)*(tile+28)),'#eae5de');d=ImageDraw.Draw(page);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
 for i,(p,label) in enumerate(zip(ims,labels)):
  v=p.crop(crop) if crop else p.copy();v.thumbnail((tile,tile));x=i%cols*tile;y=i//cols*(tile+28);page.paste(v,(x+(tile-v.width)//2,y+(tile-v.height)//2),v);d.text((x+tile/2,y+tile+4),label,fill='#28242a',font=font,anchor='mt')
 page.save(R/path)
for armor in [None,'rouge','bleue']:
 ims=[]
 for i,h in enumerate(layers,9):
  p=face(specs[0]);
  if armor:p.alpha_composite(load(S/f'armure-{armor}.png'))
  p.alpha_composite(h);p.save(P/f'{i}-{armor or "visage"}.png');ims.append(p)
 board(ims,names,f'{armor or "visages"}.png',crop=(45,30,467,452) if not armor else None)
ims=[]; labels=[]
for j,sp in enumerate(specs):
 for i,h in enumerate(layers,9):
  p=face(sp);p.alpha_composite(load(S/f'armure-{"rouge" if j%2==0 else "bleue"}.png'));p.alpha_composite(h);p.save(P/f'croise-{j+1}-{i}.png');ims.append(p);labels.append(f'Visage {j+1} / {i}')
board(ims,labels,'croises.png',cols=6,tile=230)
(R/'rapport.json').write_text(json.dumps({'corrections':records,'assemblages':42,'sources_sha256':{p.name:sha(p) for p in S.glob('*.png')},'seuil_alpha':32,'limites':'Déformation horizontale locale des mèches 11 et 14; masques de couleur transformés mais non homologués. Pas de génération IA.'},ensure_ascii=False,indent=2))
