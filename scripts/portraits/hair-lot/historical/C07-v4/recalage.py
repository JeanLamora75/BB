from pathlib import Path
from PIL import Image,ImageChops,ImageDraw
import numpy as np,hashlib,json,sys
p=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/mnt/data/C07_assembly')
o=Path(__file__).parent
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
bp=p/'human-male-base-original.png'; before=sha(bp);assert before=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
b=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS); face=b.copy(); features=Image.new('L',b.size)
for n in ['S01','E01','N01','B03']:
 t=Image.open(p/(n+'-layer.png')).convert('RGBA'); face.alpha_composite(t);features=ImageChops.lighter(features,t.getchannel('A'))
src=Image.open(p/'C07-source.png').convert('RGBA'); l=Image.new('RGBA',b.size); l.alpha_composite(src.resize((358,358),Image.Resampling.LANCZOS),(77,75))
ear=Image.open(o/'ear-mask.png').convert('L'); a=l.getchannel('A'); l.putalpha(ImageChops.multiply(ImageChops.multiply(a,ImageChops.invert(ear)),ImageChops.invert(features)))
c=face.copy();c.alpha_composite(l);l.save(o/'C07-v4-layer.png');c.save(o/'C07-v4-portrait.png');l.getchannel('A').save(o/'C07-v4-alpha-mask.png')
a=np.asarray(l.getchannel('A')); outside=int(np.count_nonzero(np.any(np.asarray(face)!=np.asarray(c),axis=2)&(a==0)));assert outside==0 and sha(bp)==before
report={'base_sha256_before':before,'base_sha256_after':sha(bp),'source_sha256':sha(p/'C07-source.png'),'layer_sha256':sha(o/'C07-v4-layer.png'),'dimensions':list(l.size),'mode':l.mode,'source_resize':[358,358],'placement':[77,75],'outside_hair_changed':outside,'ear_overlap_opaque':int(np.count_nonzero((np.asarray(ear)==255)&(a>0))),'features_overlap_opaque':int(np.count_nonzero((np.asarray(features)==255)&(a>0))),'status':'candidate; tint mask and other faces not tested','method':'uniform proportional resize from original source, alpha protection, Pillow composition'}
(o/'audit.json').write_text(json.dumps(report,indent=2)); print(report)
m=Image.new('RGB',(1024,546),'#eee');d=ImageDraw.Draw(m);m.paste(Image.open(p.parent/'C07_v3/C07-v3-portrait.png').convert('RGB'),(0,0));m.paste(c,(512,0));d.text((10,518),'C07 V3',fill='black');d.text((522,518),'C07 V4',fill='black');m.save(o/'comparaison.png')
