from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
import numpy as np, hashlib,json
R=Path('/mnt/data/BB_CI_2/inputs/assets/portraits/species/human/male'); O=Path(__file__).parent
S=Path('/mnt/data/a_clean_png_style_digital_illustration_on_a_transp.png'); B=R/'base/human-male-base-original.png'; sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(B)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(B).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
src=Image.open(S).convert('RGBA'); a=np.array(src); a[a[:,:,3]<=5]=0; src=Image.fromarray(a);src=src.crop(src.getbbox())
ear=Image.open('/mnt/data/C08_v3/ear-mask.png').convert('L'); combos=[('E01','N01','S01','B03'),('E04','N05','S03','B10'),('E03','N09','S06','B08')]
def face(ids):
 f=base.copy();union=Image.new('L',base.size)
 for folder,id in zip(['eyes','noses','eyebrows','mouths'],ids):
  p=Path('/mnt/data/B03_reduced/B03-layer.png') if id=='B03' else R/f'parts/{folder}/{id}-layer.png'; im=Image.open(p).convert('RGBA');f.alpha_composite(im);union=ImageChops.lighter(union,im.getchannel('A'))
 return f,union
f,u=face(combos[0]); sheet=Image.new('RGB',(3*512,2*540),'#eee');d=ImageDraw.Draw(sheet)
def hair(w,y):
 im=src.resize((w,round(src.height*w/src.width)),Image.Resampling.LANCZOS);l=Image.new('RGBA',(512,512));l.paste(im,((512-w)//2,y));l.putalpha(ImageChops.multiply(l.getchannel('A'),ImageChops.invert(ear)));return l
for i,(w,y) in enumerate([(155,123),(165,120),(175,116),(155,135),(165,132),(175,128)]):
 l=hair(w,y);p=f.copy();p.alpha_composite(l); x=i%3*512;yy=i//3*540;sheet.paste(p,(x,yy));d.text((x+10,yy+516),f'{w}px / y={y}',fill='black')
sheet.save(O/'trials.png')
l=hair(165,120); l.save(O/'C09-layer.png');l.getchannel('A').save(O/'C09-alpha-mask.png');ear.save(O/'ear-mask.png');tests=[]
for i,ids in enumerate(combos,1):
 f,u=face(ids);p=f.copy();p.alpha_composite(l);p.save(O/f'portrait-{i}.png'); aa=np.array(l.getchannel('A')); diff=np.any(np.array(p)!=np.array(f),axis=2);outside=int((diff & (aa==0)).sum()); ed=int((diff & (np.array(ear)>0)).sum());overlap=int(((aa>0)&(np.array(u)>0)).sum());assert outside==0 and ed==0;tests.append(dict(ids=ids,outside=outside,ear_changed=ed,feature_overlap=overlap))
assert sha(B)=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
(O/'audit.json').write_text(json.dumps(dict(base_sha256=sha(B),source_sha256=sha(S),layer_sha256=sha(O/'C09-layer.png'),width=165,y=120,tests=tests,color_mask='pending',source='standalone generated hair; not a verified local edit of original'),indent=2)); print(tests)
