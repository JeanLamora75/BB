from PIL import Image, ImageDraw
from pathlib import Path
import numpy as np, hashlib,json
R=Path('/mnt/data'); O=R/'C13'; P=R/'BB_CI_2/inputs/assets/portraits/species/human/male/parts'; B=R/'C07_assembly/human-male-base-original.png'; S=next(R.glob('postiche*png'))
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
before=sha(B); assert before=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(B).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
a=np.array(Image.open(S).convert('RGBA')); a[:,:,3][a[:,:,3]<=5]=0; a[a[:,:,3]==0]=0
native=Image.fromarray(a); native.save(O/'extraction-native.png'); crop=native.crop(native.getbbox())
combos=[('S01','E01','N01','B03'),('S03','E04','N05','B10'),('S06','E03','N09','B08')]
def face(ids):
 c=base.copy(); union=np.zeros((512,512),bool)
 for i,f in zip(ids,['eyebrows','eyes','noses','mouths']):
  p=R/'B03_reduced/B03-layer.png' if i=='B03' else P/f/(i+'-layer.png'); l=Image.open(p).convert('RGBA'); assert l.size==(512,512); c.alpha_composite(l); union|=np.array(l.getchannel('A'))>0
 return c,union
f,_=face(combos[0]); sheet=Image.new('RGB',(1536,1080),'white'); d=ImageDraw.Draw(sheet)
for i,(w,y) in enumerate([(224,96),(240,92),(256,86),(224,104),(240,104),(256,100)]):
 h=round(crop.height*w/crop.width); l=Image.new('RGBA',(512,512)); l.paste(crop.resize((w,h),Image.Resampling.LANCZOS),((512-w)//2,y)); c=f.copy(); c.alpha_composite(l); x=i%3*512; yy=i//3*540; sheet.paste(c,(x,yy)); d.text((x+10,yy+515),f'{w} px / y={y}',fill='black')
sheet.save(O/'trials.png')
w,y=240,92
l=Image.new('RGBA',(512,512)); l.paste(crop.resize((w,round(crop.height*w/crop.width)),Image.Resampling.LANCZOS),((512-w)//2,y)); l.save(O/'C13-layer.png'); l.getchannel('A').save(O/'C13-alpha-mask.png')
alpha=np.array(l.getchannel('A'))>0
reports=[]
for i,ids in enumerate(combos,1):
 f,features=face(ids); c=f.copy(); c.alpha_composite(l); c.save(O/f'portrait-{i}.png'); diff=np.any(np.array(f)!=np.array(c),axis=2); reports.append({'portrait':i,'parts':ids,'outside_hair_changed':int((diff&~alpha).sum()),'feature_pixels_covered':int((alpha&features).sum())})
assert sha(B)==before
(O/'audit.json').write_text(json.dumps({'base_sha256_before_after':before,'source_sha256':sha(S),'layer_sha256':sha(O/'C13-layer.png'),'size':l.size,'mode':l.mode,'bbox':l.getbbox(),'placement':{'width':w,'top':y},'tests':reports,'limitations':['source generated separately, local edit of original not demonstrated','ears intentionally covered by hairstyle','colorization mask not qualified']},indent=2))
print(reports)
