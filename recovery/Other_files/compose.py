from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np, hashlib, json
R=Path('/mnt/data'); O=Path(__file__).parent
p=R/'ghostwriter_images/context/b05b4b5b-83c1-5fb3-87c6-9e555960acd8.png'; s=R/'coiffure_cuivrée_ondulée_en_style_bd.png'
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
h=sha(p); assert h=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
src=Image.open(s).convert('RGBA'); a=np.array(src); a[:,:,3][a[:,:,3]<10]=0; src=Image.fromarray(a); crop=src.crop(src.getbbox()); w=205; patch=crop.resize((w,round(w*crop.height/crop.width)),Image.Resampling.LANCZOS)
layer=Image.new('RGBA',(512,512)); layer.alpha_composite(patch,(153,86))
# Protect actual ear silhouettes in the original 512 px coordinate system.
mask=Image.new('L',(512,512)); d=ImageDraw.Draw(mask)
d.polygon([(188,215),(184,210),(180,210),(177,214),(176,225),(175,235),(178,245),(183,255),(188,261),(193,261),(196,255),(194,238),(192,222)],fill=255)
d.polygon([(322,215),(327,210),(331,210),(334,214),(335,224),(336,235),(333,245),(328,255),(324,261),(319,261),(316,255),(318,237),(320,222)],fill=255)
a=np.array(layer); a[:,:,3][np.array(mask)>0]=0; layer=Image.fromarray(a); layer.save(O/'C06-layer.png');layer.getchannel('A').save(O/'C06-color-mask.png');mask.save(O/'ear-mask.png')
mat=Image.new('RGB',(960,860),'#eeeae6'); d=ImageDraw.Draw(mat); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16); audit=[]
for i in range(6):
 before=Image.open(R/'bb-visages'/f'portrait-{i+1}.png').convert('RGBA'); im=Image.alpha_composite(before,layer); diff=np.any(np.array(im)!=np.array(before),axis=2); outside=int(np.sum(diff&(a[:,:,3]==0))); ears=int(np.sum(diff&(np.array(mask)>0))); assert outside==ears==0; im.save(O/f'portrait-{i+1}.png'); x=i%3*320;y=i//3*430;mat.paste(im.crop((140,70,372,350)).resize((310,374),Image.Resampling.LANCZOS),(x+5,y+35));d.text((x+15,y+8),f'C06 V2 — Portrait {i+1}',font=f,fill='black');audit.append({'outside':outside,'ear_pixels_changed':ears})
mat.save(O/'matrix.png');assert sha(p)==h
(O/'audit.json').write_text(json.dumps({'base_sha256':h,'source_sha256':sha(s),'tests':audit,'status':'exploratory; isolated AI artwork, manual placement and ear mask'},indent=2))
