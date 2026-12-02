from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,hashlib,json
p=Path('/mnt/data'); o=p/'bb-b08';o.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/1126a5a0-a652-57a6-bf26-4a5d90b03f05.png'; digest=lambda f:hashlib.sha256(f.read_bytes()).hexdigest(); h=digest(bp);assert h=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
a=np.array(Image.open(p/'bouche_cuivrée_souriante_en_style_comics.png').convert('RGBA'));a[a[:,:,3]<10]=0
im=Image.fromarray(a); crop=im.crop(im.getbbox()).resize((60,30),Image.Resampling.LANCZOS); mouth=Image.new('RGBA',(512,512));mouth.alpha_composite(crop,(226,263));mouth.save(o/'B08-layer.png')
configs=[('Rase',[]),('Trois jours',['BB_stubble_512.png']),('Barbe courte',['BB_beard_short_01_512.png']),('Barbe fournie',['BB_beard_full_v2_512.png']),('Chevron',['bb-p06-v2/P06-layer.png']),('Guidon',['bb-p07/P07-layer.png']),('Bouc',['bb-p10-v3/P10-layer.png']),('Tresse + guidon',['bb-p04/P04-layer.png','bb-p07/P07-layer.png'])]
board=Image.new('RGB',(1024,4*536),'white');d=ImageDraw.Draw(board);audit=[]
for i,(name,files) in enumerate(configs):
 layers=[Image.open(p/f).convert('RGBA') for f in files];assert all(l.size==(512,512) for l in layers)
 # Mouth above beard but standalone moustaches above mouth, to preserve hair overlap.
 ordered=([l for f,l in zip(files,layers) if not ('P06-layer' in f or 'P07-layer' in f)]+[mouth]+[l for f,l in zip(files,layers) if ('P06-layer' in f or 'P07-layer' in f)])
 result=base.copy();union=np.zeros((512,512),bool)
 for l in ordered:result.alpha_composite(l);union|=np.array(l)[:,:,3]>0
 changed=np.any(np.array(result)!=np.array(base),axis=2);outside=int((changed&~union).sum());assert outside==0
 result.save(o/f'B08-{i}.png'); x=i%2*512;y=i//2*536;board.paste(result.convert('RGB'),(x,y));d.text((x+12,y+514),name,fill='black');audit.append({'name':name,'outside_changed':outside})
board.save(o/'matrix.png');assert digest(bp)==h
(o/'audit.json').write_text(json.dumps({'base_sha256':h,'mouth_size':[60,30],'mouth_position':[226,263],'method':'Pillow alpha compositing, not official adaptive compositor','tests':audit},indent=2))
