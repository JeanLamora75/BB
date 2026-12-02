from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
import numpy as np, hashlib,json
from scipy.ndimage import map_coordinates
R=Path('/mnt/data'); O=R/'bb-p10-v3'; O.mkdir(exist_ok=True)
bp=R/'ghostwriter_images/context/b05b4b5b-83c1-5fb3-87c6-9e555960acd8.png'
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
expected='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
assert sha(bp)==expected
base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
a=np.array(Image.open(R/'bb-p10-v2/P10-layer.png').convert('RGBA')); b=np.zeros_like(a)
# Per-column stretch, root fixed, lower edge extended to cover jaw contour.
for x in range(512):
 ys=np.flatnonzero(a[:,x,3]>5)
 if not len(ys): continue
 top,bot=ys[0],ys[-1]; delta=7 if abs(x-256)<30 else 5
 if bot==top: delta=0
 target=np.arange(top,min(512,bot+delta+1)); src=top+(target-top)*(bot-top)/max(1,bot+delta-top)
 alpha=a[:,x,3].astype(float)/255
 prem=a[:,x,:3]*alpha[:,None]
 aa=np.interp(src,np.arange(512),alpha); pp=np.stack([np.interp(src,np.arange(512),prem[:,k]) for k in range(3)],axis=1)
 b[target,x,3]=np.round(aa*255).astype('uint8'); b[target,x,:3]=np.round(np.divide(pp,aa[:,None],out=np.zeros_like(pp),where=aa[:,None]>0)).clip(0,255).astype('uint8')
lay=Image.fromarray(b); lay.save(O/'P10-layer.png')
paths={'B01':R/'BB_B01_v3_layer_512.png','B03':R/'bb-b03-corrected/B03-layer-v4.png','P06':R/'bb-p06-v2/P06-layer.png','P07':R/'bb-p07/P07-layer.png'}
assets={k:Image.open(p).convert('RGBA') for k,p in paths.items()}; tests=[]
for name,keys in [('seul',[]),('B01',['B01']),('B03',['B03']),('B01-P06',['B01','P06']),('B01-P07',['B01','P07'])]:
 out=base.copy(); mask=Image.new('L',(512,512)); beard=lay.copy()
 if 'B03' in keys:
  protect=Image.new('L',(512,512)); ImageDraw.Draw(protect).polygon([(220,266),(232,269),(256,269),(280,269),(292,266),(284,280),(274,290),(264,297),(248,297),(237,291),(228,280)],fill=255); beard.putalpha(ImageChops.multiply(beard.getchannel('A'),ImageChops.invert(protect)))
 for im in [*(assets[k] for k in keys if k.startswith('B')),beard,*(assets[k] for k in keys if k.startswith('P'))]:
  out.alpha_composite(im); mask=ImageChops.lighter(mask,im.getchannel('A'))
 changed=int((np.any(np.array(out)!=np.array(base),axis=2)&(np.array(mask)==0)).sum()); assert changed==0
 out.save(O/f'P10-{name}.png'); tests.append({'id':name,'outside_changed':changed})
assert sha(bp)==expected
mat=Image.new('RGB',(1024,1064),'white'); d=ImageDraw.Draw(mat)
for i,(name,label) in enumerate([('B01','B01 - Neutre'),('B03','B03 - Sourire'),('B01-P06','B01 + P06'),('B01-P07','B01 + P07')]):
 xx=i%2*512; yy=i//2*532; mat.paste(Image.open(O/f'P10-{name}.png').convert('RGB'),(xx,yy)); d.text((xx+10,yy+514),label,fill='black')
mat.save(O/'matrix.png')
comp=Image.new('RGB',(1024,532),'white'); d=ImageDraw.Draw(comp)
for i,p in enumerate([R/'bb-p10-v2/P10-B01.png',O/'P10-B01.png']): comp.paste(Image.open(p).convert('RGB'),(i*512,0)); d.text((i*512+10,514),['V2 - Avant','V3 - Apres'][i],fill='black')
comp.save(O/'comparison.png'); (O/'audit.json').write_text(json.dumps({'base_sha256':expected,'method':'Pillow; column-wise alpha-premultiplied vertical stretch 5-7px; provisional B03 protection, not official adaptive compositor','tests':tests},indent=2))
