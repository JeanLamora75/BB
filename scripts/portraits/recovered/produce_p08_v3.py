from PIL import Image, ImageChops, ImageDraw
from pathlib import Path
import hashlib,json
p=Path('/mnt/data'); out=p/'bb-p08-v3';out.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/2424dfb8-f2eb-5b40-9044-4fa3ad70bb8d.png'
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
expected='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844';assert sha(bp)==expected
base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
src=Image.open(p/'a_clean_transparent_png_image_on_a_checkerboard_al.png').convert('RGBA');layer=Image.new('RGBA',(512,512))
for box,x in [((420,280,680,650),188),((1095,280,1355,650),309)]:
 a=src.crop(box);a.putalpha(a.getchannel('A').point([0 if i<16 else i for i in range(256)]));a=a.crop(a.getbbox());a=a.resize((15,37),Image.Resampling.LANCZOS);layer.alpha_composite(a,(x,198))
layer.save(out/'P08-layer.png'); configs={'seuls':[],'B01':['BB_B01_v3_layer_512.png'],'B03':['bb-b03-corrected/B03-layer-v4.png'],'B01-P07':['BB_B01_v3_layer_512.png','bb-p07/P07-layer.png']};audit={}
for name,paths in configs.items():
 im=base.copy();mask=Image.new('L',base.size)
 for c in [*(Image.open(p/f).convert('RGBA') for f in paths),layer]:
  assert c.size==base.size;im.alpha_composite(c);mask=ImageChops.lighter(mask,c.getchannel('A'))
 outside=mask.point([255]+[0]*255);assert all(not ImageChops.multiply(c,outside).getbbox() for c in ImageChops.difference(im,base).split());audit[name]={'outside_changed':0,'outside_pixels':mask.histogram()[0]};im.save(out/f'P08-{name}.png')
assert sha(bp)==expected
matrix=Image.new('RGB',(1024,1064),'white');d=ImageDraw.Draw(matrix)
for i,name in enumerate(configs):
 x=i%2*512;y=i//2*532;matrix.paste(Image.open(out/f'P08-{name}.png'),(x,y));d.text((x+10,y+514),name,fill='black')
matrix.save(out/'matrix.png');(out/'audit.json').write_text(json.dumps({'base_sha256':expected,'tests':audit,'method':'Pillow alpha composite; no adaptive masks','crop':'central hair section, straight cut','size':[15,37]},indent=2));print(audit)
