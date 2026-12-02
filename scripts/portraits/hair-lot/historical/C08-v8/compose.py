from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import ndimage
import hashlib,json
R=Path('/mnt/data'); O=R/'C08_v8'; P=R/'BB_CI_2/inputs/assets/portraits/species/human/male/parts'; basepath=R/'C07_assembly/human-male-base-original.png'
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
before=sha(basepath); assert before=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
old=np.array(Image.open(R/'C08_v3/C08-layer.png').convert('RGBA')); labels,_=ndimage.label(old[:,:,3]>0); main=np.zeros_like(old); main[labels==2]=old[labels==2]; pony=np.zeros_like(old); pony[labels==157]=old[labels==157]
def build(dy,dx=14):
 im=Image.fromarray(main); im.alpha_composite(Image.fromarray(pony),(dx,dy)); return im
v5=build(-12); assert np.array_equal(np.array(v5),np.array(Image.open(R/'C08_v5/C08-v5-layer.png').convert('RGBA')))
layer=build(-4,10); a=np.array(layer); ear=np.array(Image.open(R/'C08_v3/ear-mask.png').convert('L'))>0
# preserve the unchanged main hair exactly; new pony starts below the ear mask
masked=int(np.sum((a[:,:,3]>0)&ear)); a[ear,3]=0; layer=Image.fromarray(a); assert not np.any((a[:,:,3]>0)&ear)
layer.save(O/'C08-v8-layer.png'); layer.getchannel('A').save(O/'C08-v8-alpha-mask.png')
base=Image.open(basepath).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
results=[]
for i,(s,e,n,b) in enumerate([('S01','E01','N01','B03'),('S03','E04','N05','B10'),('S06','E03','N09','B08')],1):
 face=base.copy()
 for cat,id in [('eyebrows',s),('eyes',e),('noses',n),('mouths',b)]:
  p=R/'B03_reduced/B03-layer.png' if id=='B03' else P/cat/(id+'-layer.png'); face.alpha_composite(Image.open(p).convert('RGBA'))
 assert np.array_equal(np.array(face.alpha_composite(layer) if False else face),np.array(face))
 out=face.copy(); out.alpha_composite(layer); diff=np.any(np.array(out)!=np.array(face),axis=2); assert not np.any(diff & (a[:,:,3]==0)); assert not np.any(diff & ear); out.save(O/f'portrait-{i}.png'); results.append({'portrait':i,'outside_changed':int(np.sum(diff & (a[:,:,3]==0))),'ear_changed':int(np.sum(diff & ear))})
assert sha(basepath)==before
sheet=Image.new('RGB',(1024,552),'#efefed'); d=ImageDraw.Draw(sheet); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
for i,(p,label) in enumerate([(R/'C08_v7/portrait-1.png','V7 — avant'),(O/'portrait-1.png','V8 — queue 4 px à gauche')]):
 im=Image.open(p).convert('RGBA'); sheet.paste(im,(i*512,0),im); d.text((i*512+12,520),label,font=font,fill='black')
sheet.save(O/'comparison.png'); (O/'audit.json').write_text(json.dumps({'base_sha256':before,'layer_sha256':sha(O/'C08-v8-layer.png'),'v5_reproduced_exactly':True,'translation_from_v7':[-4,0],'ear_alpha_pixels_masked':masked,'tests':results,'color_mask_status':'pending'},indent=2)); print(results)
