from PIL import Image,ImageDraw,ImageFont
import numpy as np, hashlib,json
from pathlib import Path
root=Path('/mnt/data'); out=root/'bb-b09-v2'; out.mkdir(exist_ok=True)
bp=root/'ghostwriter_images/context/b05b4b5b-83c1-5fb3-87c6-9e555960acd8.png'; sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
before=sha(bp); base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
a=np.array(Image.open(root/'lèvres_masculines_stylisées_en_bande_dessinée.png').convert('RGBA')); a[a[:,:,3]<10]=0
crop=Image.fromarray(a); crop=crop.crop(crop.getbbox()); layer=Image.new('RGBA',(512,512)); layer.alpha_composite(crop.resize((66,17),Image.Resampling.LANCZOS),(223,268)); layer.save(out/'B09-layer.png')
paths=[('Rase',None),('P01 - Trois jours','BB_stubble_512.png'),('P02 - Courte','BB_beard_short_01_512.png'),('P03 - Fournie','BB_beard_full_v2_512.png'),('P04 - Une tresse','bb-p04/P04-layer.png'),('P05 - Deux tresses','bb-p05-corrected/P05-layer.png'),('P06 - Chevron','bb-p06-v2/P06-layer.png'),('P07 - Guidon','bb-p07/P07-layer.png'),('P08 - Favoris','bb-p08-v4/P08-layer.png'),('P09 - Rouflaquettes','bb-p09-v4/P09-layer.png'),('P10 - Bouc','bb-p10-v3/P10-layer.png')]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20); mat=Image.new('RGB',(960,((len(paths)+2)//3)*345),'#e9e5e2'); d=ImageDraw.Draw(mat); tests=[]
for i,(name,p) in enumerate(paths):
 if p and not (root/p).exists(): print('missing',p); continue
 hair=Image.open(root/p).convert('RGBA') if p else Image.new('RGBA',(512,512)); assert hair.size==(512,512)
 img=base.copy(); img.alpha_composite(layer); img.alpha_composite(hair); img.save(out/f'{i:02}.png')
 mask=(np.array(layer)[:,:,3]>0)|(np.array(hair)[:,:,3]>0); diff=np.any(np.array(img)!=np.array(base),axis=2); tests.append({'name':name,'outside_changed':int((diff&~mask).sum())})
 x=i%3*320;y=i//3*345; mat.paste(img.crop((128,100,384,356)).resize((320,320)),(x,y)); d.text((x+8,y+320),name,font=font,fill='#202020')
mat.save(out/'matrix.png'); json.dump({'base_sha256':before,'base_unchanged':before==sha(bp),'crop_size':crop.size,'mouth_size':[66,17],'position':[223,268],'tests':tests,'method':'Pillow alpha composite, not official adaptive compositor'},open(out/'audit.json','w'),indent=2); print(before,tests)
