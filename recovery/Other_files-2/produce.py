from PIL import Image, ImageDraw
import numpy as np, hashlib, json
from pathlib import Path
root=Path('/mnt/data'); out=root/'bb-n03'
p=root/'ghostwriter_images/context/b05b4b5b-83c1-5fb3-87c6-9e555960acd8.png'; sha=lambda:hashlib.sha256(p.read_bytes()).hexdigest()
expected='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'; assert sha()==expected
base=Image.open(p).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
src=Image.open(root/'a_clean_digital_illustration_on_transparent_backgr.png').convert('RGBA'); a=np.array(src); a[a[:,:,3]<20,3]=0; src=Image.fromarray(a); crop=src.crop(src.getbbox()); print('crop',crop.size)
# Preserve source proportions, position nostrils above upper lip.
w=25; h=55; nose=crop.resize((w,h),Image.Resampling.LANCZOS); layer=Image.new('RGBA',(512,512)); layer.alpha_composite(nose,(256-w//2,256-h)); layer.save(out/'N03-layer.png')
items=[('Nez seul',[]),('B01',['BB_B01_v3_layer_512.png']),('B03',['bb-b03-corrected/B03-layer-v4.png']),('B01 + P07',['BB_B01_v3_layer_512.png','bb-p07/P07-layer.png'])]; matrix=Image.new('RGB',(800,860),'white'); d=ImageDraw.Draw(matrix); audit=[]
for i,(label,paths) in enumerate(items):
 layers=[layer]+[Image.open(root/f).convert('RGBA') for f in paths]; im=base.copy(); mask=np.zeros((512,512),bool)
 for l in layers:
  assert l.size==(512,512); im.alpha_composite(l); mask|=np.array(l)[:,:,3]>0
 changed=int(np.any(np.array(im)!=np.array(base),axis=2)[~mask].sum()); assert changed==0; audit.append({'label':label,'outside_changed':changed}); im.save(out/f'N03-{i}.png'); x=i%2*400;y=i//2*430; matrix.paste(im.crop((136,106,376,346)).resize((400,400)),(x,y)); d.text((x+12,y+407),label,fill='black')
matrix.save(out/'matrix.png'); assert sha()==expected; (out/'audit.json').write_text(json.dumps({'base_sha256':sha(),'size':[w,h],'tests':audit,'status':'exploratory'},indent=2))
