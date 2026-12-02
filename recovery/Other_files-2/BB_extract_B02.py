from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import hashlib, numpy as np
r=Path('/mnt/data'); p=r/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'; q=r/'a_hyper_detailed_comic_style_head_and_shoulders_po.png'
sha=lambda: hashlib.sha256(p.read_bytes()).hexdigest()
before=sha(); assert before=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
b=Image.open(p).convert('RGBA'); s=Image.open(q).convert('RGBA'); assert b.size==s.size==(1254,1254)
# Coordinates traced on 3x detail, excluding surrounding skin and philtrum.
pts=[(78,116),(89,98),(110,91),(126,106),(153,115),(202,119),(255,110),(311,98),(359,88),(390,85),(420,96),(451,102),(477,95),(510,83),(548,84),(598,94),(647,104),(702,107),(744,101),(777,84),(786,72),(804,80),(823,104),(801,105),(780,111),(750,137),(708,170),(665,204),(614,228),(563,246),(505,256),(451,260),(394,254),(340,246),(286,228),(237,203),(194,174),(151,141),(121,119),(99,125)]
m=Image.new('L',(870,375)); ImageDraw.Draw(m).polygon(pts,fill=255); m=m.filter(ImageFilter.GaussianBlur(4)).resize((290,125),Image.Resampling.LANCZOS)
a=s.crop((480,585,770,710)); a.putalpha(m); a=a.resize((188,81),Image.Resampling.LANCZOS)
l=Image.new('RGBA',b.size); l.alpha_composite(a,(533,640))
for tag,base,layer in [('native',b,l),('512',b.resize((512,512),Image.Resampling.LANCZOS),l.resize((512,512),Image.Resampling.LANCZOS))]:
 out=Image.alpha_composite(base,layer); mask=np.asarray(layer)[:,:,3]==0; assert np.array_equal(np.asarray(base)[mask],np.asarray(out)[mask]); print(tag,mask.sum(), 'outside identical'); out.save(r/f'BB_B02_assembly_{tag}.png'); layer.save(r/f'BB_B02_layer_{tag}.png')
assert sha()==before
# Diagnostic only; stubble is not fully homologated.
b=b.resize((512,512),Image.Resampling.LANCZOS); st=Image.open(r/'BB_stubble_512.png').convert('RGBA'); mo=Image.open(r/'BB_B02_layer_512.png').convert('RGBA'); out=Image.alpha_composite(Image.alpha_composite(b,st),mo); mask=(np.asarray(st)[:,:,3]==0)&(np.asarray(mo)[:,:,3]==0); assert np.array_equal(np.asarray(b)[mask],np.asarray(out)[mask]); print('stubble',mask.sum()); out.save(r/'BB_B02_stubble.png')
