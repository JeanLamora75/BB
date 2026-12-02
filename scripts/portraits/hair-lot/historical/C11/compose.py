from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
import numpy as np, hashlib, json
R=Path('/mnt/data'); O=R/'C11'; A=R/'BB_CI_2/inputs/assets/portraits/species/human/male'; P=A/'parts'
basepath=R/'C07_assembly/human-male-base-original.png'; srcpath=R/'a_standalone_digital_illustration_hair_asset_on_a.png'
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
original=sha(basepath); assert original=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(basepath).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
source=Image.open(srcpath).convert('RGBA'); arr=np.array(source); arr[arr[:,:,3]<=5]=0
source=Image.fromarray(arr); source=source.crop(source.getchannel('A').getbbox())
ear=Image.open(R/'C08_v3/ear-mask.png').convert('L')
combos=[('E01','N01','S01','B03'),('E04','N05','S03','B10'),('E03','N09','S06','B08')]
def load(k):
 p=R/'B03_reduced/B03-layer.png' if k=='B03' else P/({'E':'eyes','N':'noses','S':'eyebrows','B':'mouths'}[k[0]])/(k+'-layer.png')
 return Image.open(p).convert('RGBA')
faces=[]; protections=ear.copy()
for ids in combos:
 face=base.copy()
 for k in ids:
  im=load(k); face.alpha_composite(im); protections=ImageChops.lighter(protections,im.getchannel('A').point(lambda a:255 if a else 0))
 faces.append(face)
def layer(w,y):
 h=round(source.height*w/source.width); im=source.resize((w,h),Image.Resampling.LANCZOS); l=Image.new('RGBA',(512,512)); l.paste(im,((512-w)//2,y)); a=l.getchannel('A'); l.putalpha(ImageChops.multiply(a,ImageChops.invert(protections))); return l
trials=[(160,101),(170,95),(170,101),(180,93),(180,101),(185,96)]
sheet=Image.new('RGB',(3*320,2*355),'white'); d=ImageDraw.Draw(sheet)
for i,(w,y) in enumerate(trials):
 f=faces[0].copy(); f.alpha_composite(layer(w,y)); x=i%3*320; yy=i//3*355; sheet.paste(f.resize((320,320)),(x,yy)); d.text((x+10,yy+327),f'{w}px / y={y}',fill='black')
sheet.save(O/'trials.png')
w,y=170,101
hair=layer(w,y); hair.save(O/'C11-layer.png'); hair.getchannel('A').save(O/'C11-alpha-mask.png'); ear.save(O/'ear-mask.png')
a=np.array(hair.getchannel('A')); e=np.array(ear); checks=[]
for i,(face,ids) in enumerate(zip(faces,combos),1):
 f=face.copy(); f.alpha_composite(hair); f.save(O/f'portrait-{i}.png'); delta=np.any(np.array(f)!=np.array(face),axis=2); features=np.maximum.reduce([np.array(load(k).getchannel('A')) for k in ids]); checks.append({'portrait':i,'parts':ids,'outside_hair_changed':int(np.count_nonzero(delta&(a==0))),'ear_changed':int(np.count_nonzero(delta&(e>0))),'feature_overlap':int(np.count_nonzero((a>0)&(features>0)))})
assert sha(basepath)==original
report={'base_sha256':original,'source_sha256':sha(srcpath),'layer_sha256':sha(O/'C11-layer.png'),'size':hair.size,'mode':hair.mode,'placement':{'width':w,'y':y},'checks':checks,'limitations':['source generated separately; local edit of original not proven','skin-like pixels in shaved sides not ruled out','alpha mask only; color mask and armor compatibility pending']}; (O/'audit.json').write_text(json.dumps(report,indent=2)); print(report)
