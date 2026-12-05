from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageFont
import numpy as np, hashlib,json
r=Path('/mnt/data'); out=r/'elf_lot3_pillow';out.mkdir(exist_ok=True);(out/'calques').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
bp=r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png'; sp=r/'planche_d_assets_faciaux_d_elfe_mâle.png'; initial=sha(bp);base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS);sheet=Image.open(sp).convert('RGB').resize((1408,1056),Image.Resampling.LANCZOS)
old={p.stem:p for p in (r/'elf_mouth_revision/calques').glob('*.png')}; hashes={k:sha(p) for k,p in old.items()};layers={k:Image.open(p).convert('RGBA') for k,p in old.items()}
def make(k,box,polys,target,brow=False,gray=False):
 c=sheet.crop(box); m=Image.new('L',c.size);d=ImageDraw.Draw(m)
 for p in polys:d.polygon(p,fill=255)
 m=m.filter(ImageFilter.GaussianBlur(5 if not brow else .6)); a=np.asarray(c).astype(float);al=np.asarray(m).astype(float)/255
 if brow:
  # checkerboard is neutral; extract brown ink and dark hairs only
  al*=np.maximum(np.clip((a[:,:,0]-a[:,:,2]-8)/22,0,1),np.clip((185-a.mean(2))/65,0,1))
 elif gray:
  # map grayscale skin to warm reference skin, retain dark ink and light sclera
  lum=a.mean(2); weight=np.clip((lum-35)/90,0,1)*np.clip((235-lum)/40,0,1);a+=weight[:,:,None]*np.array([55,13,-13]);a=np.clip(a,0,255)
 c=Image.fromarray(a.astype('uint8')).convert('RGBA');c.putalpha(Image.fromarray((al*255).astype('uint8')));x,y,w,h=target;c=c.resize((w,h),Image.Resampling.LANCZOS);im=Image.new('RGBA',(512,512));im.paste(c,(x,y));im.save(out/'calques'/f'{k}.png');layers[k]=im
# tightly local masks, no panel frame or labels
for i,x in enumerate([20,367,713,1059],11):
 make(f'E{i}',(x,183,x+330,315),[[(3,56),(30,40),(70,33),(115,38),(150,66),(153,92),(120,117),(65,124),(22,100)],[(177,66),(213,38),(258,33),(300,40),(327,56),(310,100),(265,124),(210,117),(177,92)]],(199,192,114,42),gray=i==13)
for i,x in enumerate([22,369,713,1057],11):
 make(f'S{i}',(x,515,x+328,617),[[(2,0),(326,0),(326,101),(2,101)]],(201,176,110,34),brow=True)
for i,x in enumerate([22,240,457],8):
 make(f'N{i:02}',(x,801,x+202,962),[[(68,3),(133,3),(136,48),(165,80),(175,105),(155,130),(120,151),(82,151),(47,130),(27,105),(37,80),(65,48)]],(224,199,62,69))
for i,x in enumerate([690,930,1170],7):
 make(f'B{i:02}',(x,831,x+222,936),[[(20,37),(50,20),(90,13),(130,13),(180,7),(211,2),(220,18),(195,45),(160,67),(113,96),(65,79),(25,59),(12,48)]],(211,263,88,39))
combos=[(11,11,1,1),(2,2,8,3),(4,4,2,7),(11,11,8,7),(12,12,10,8),(13,13,9,2),(14,14,3,9),(6,6,8,5),(3,3,10,9),(13,14,1,6),(1,1,9,8),(14,13,10,4)]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);board=Image.new('RGB',(960,1380),'#e9e5e2');zoom=Image.new('RGB',(900,1280),'#e9e5e2');d=ImageDraw.Draw(board);zd=ImageDraw.Draw(zoom); audit=[]
for j,(e,s,n,b) in enumerate(combos):
 ids=[f'E{e:02}',f'S{s:02}',f'N{n:02}',f'B{b:02}'];im=base.copy();support=np.zeros((512,512),bool)
 for k in ids:im=Image.alpha_composite(im,layers[k]);support |= np.asarray(layers[k].getchannel('A'))>0
 assert np.array_equal(np.asarray(im)[~support],np.asarray(base)[~support]);p=out/('_'.join(ids)+'.png');im.save(p);audit.append(dict(ids=ids,sha256=sha(p),outside_alpha_unchanged=True));x=j%3*320;y=j//3*345;board.paste(im.convert('RGB').resize((320,320),Image.Resampling.LANCZOS),(x,y));d.text((x+8,y+324),' / '.join(ids),font=font,fill='#222');x=j%3*300;y=j//3*320;zoom.paste(im.crop((166,118,346,298)).convert('RGB').resize((300,300),Image.Resampling.LANCZOS),(x,y));zd.text((x+8,y+301),' / '.join(ids),font=font,fill='#222')
assert sha(bp)==initial and all(sha(p)==hashes[k] for k,p in old.items());board.save(r/'elf_lot3_pillow_assemblages.png');zoom.save(r/'elf_lot3_pillow_details.png');(out/'audit.json').write_text(json.dumps(dict(base_sha256=initial,source_sha256=sha(sp),old_assets=hashes,new_assets={p.stem:sha(p) for p in (out/'calques').glob('*.png')},assemblages=audit),indent=2));print(len(old),len(list((out/'calques').glob('*.png'))),len(audit))
