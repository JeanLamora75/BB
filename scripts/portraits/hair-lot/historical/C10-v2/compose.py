from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
import numpy as np, hashlib,json
R=Path('/mnt/data'); O=R/'C10_v2'; A=R/'BB_CI_2/inputs/assets/portraits/species/human/male'; bp=A/'base/human-male-base-original.png'; sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
before=sha(bp); assert before=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
cut=Image.open(R/'C10/C10-extraction-native.png').convert('RGBA'); arr=np.array(cut); y=np.indices(arr.shape[:2])[0]; split=round(250*cut.height/512)
upper=arr.copy();upper[y>=split]=0; lower=arr.copy();lower[y<split]=0
size=307
front=Image.new('RGBA',(512,512));front.alpha_composite(Image.fromarray(upper).resize((size,size),Image.Resampling.LANCZOS),(102,100))
# independently move the braids outward 6 pixels each, so they emerge behind the ears
back=Image.new('RGBA',(512,512)); x=np.indices(arr.shape[:2])[1]
for side,dx in [(x<cut.width/2,-6),(x>=cut.width/2,6)]:
 a=lower.copy();a[~side]=0;back.alpha_composite(Image.fromarray(a).resize((size,size),Image.Resampling.LANCZOS),(102+dx,100))
em=Image.open(R/'C10/ear-mask.png').convert('L'); base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
# explicit anatomical occlusion envelope: trace neck/ear contour, only applied to rear braids
occ=Image.new('L',(512,512));d=ImageDraw.Draw(occ);d.polygon([(174,210),(195,207),(210,245),(303,245),(319,207),(337,210),(337,241),(322,264),(322,319),(335,336),(385,360),(385,512),(125,512),(125,360),(177,336),(190,319),(190,264),(176,248)],fill=255)
back.putalpha(ImageChops.multiply(back.getchannel('A'),ImageChops.invert(ImageChops.lighter(occ,em))))
combos=[('E01','N01','S01','B03'),('E04','N05','S03','B10'),('E03','N09','S06','B08')]; faces=[]; prot=em.copy()
for e,n,s,b in combos:
 face=base.copy()
 for folder,id in [('eyes',e),('noses',n),('eyebrows',s),('mouths',b)]:
  p=R/'B03_reduced/B03-layer.png' if id=='B03' else A/'parts'/folder/(id+'-layer.png'); f=Image.open(p).convert('RGBA');face.alpha_composite(f);prot=ImageChops.lighter(prot,f.getchannel('A'))
 faces.append(face)
for im in [front,back]:
 alpha=np.array(im.getchannel('A'));alpha[np.array(prot)>0]=0;im.putalpha(Image.fromarray(alpha))
layer=back.copy();layer.alpha_composite(front);layer.save(O/'C10-v2-layer.png');layer.getchannel('A').save(O/'C10-v2-alpha-mask.png');front.save(O/'front.png');back.save(O/'rear-braids.png');occ.save(O/'rear-occlusion-mask.png');em.save(O/'ear-mask.png')
checks=[]
for i,face in enumerate(faces,1):
 out=face.copy();out.alpha_composite(layer);out.save(O/f'portrait-{i}.png');diff=np.any(np.array(out)!=np.array(face),axis=2);checks.append({'portrait':i,'outside_changed':int(np.sum(diff&(np.array(layer.getchannel('A'))==0))),'ear_changed':int(np.sum(diff&(np.array(em)>0))),'protected_overlap':int(np.sum((np.array(prot)>0)&(np.array(layer.getchannel('A'))>0)))})
assert sha(bp)==before
sheet=Image.new('RGB',(1024,540),'#f4f3ef');sheet.paste(Image.open(R/'C10/portrait-1.png').convert('RGB'),(0,0));sheet.paste(Image.open(O/'portrait-1.png').convert('RGB'),(512,0));d=ImageDraw.Draw(sheet);d.text((12,520),'V1',fill='black');d.text((524,520),'V2',fill='black');sheet.save(O/'comparison.png')
(O/'audit.json').write_text(json.dumps({'base_sha256':before,'layer_sha256':sha(O/'C10-v2-layer.png'),'upper_shift_y':5,'braids_shift_x':[-6,6],'checks':checks,'limitations':'Manual rear occlusion envelope; source skin exclusion not certified; tint mask and armor tests pending.'},indent=2));print(checks)
