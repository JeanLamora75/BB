from pathlib import Path
from PIL import Image, ImageChops, ImageDraw
from adaptive_compositor import compose, digest, support, SIZE
import json
p=Path('/mnt/data'); out=p/'bb-p04';out.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'; sha=digest(bp);assert sha=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA').resize(SIZE,Image.Resampling.LANCZOS)
src=Image.open(p/'a_transparent_background_digital_illustration_com.png').convert('RGBA'); src.putalpha(src.getchannel('A').point([0 if i<=16 else i for i in range(256)])); crop=src.crop(src.getchannel('A').getbbox()); w=134; h=round(crop.height*w/crop.width); piece=crop.resize((w,h),Image.Resampling.LANCZOS)
beard=Image.new('RGBA',SIZE);beard.paste(piece,(189,220));beard.save(out/'P04-layer.png')
empty=Image.new('RGBA',SIZE); zero=Image.new('L',SIZE)
plain,a=compose(base,empty,zero,zero,{'beard':beard});plain.save(out/'P04-rase.png')
rows=[('B01','BB_B01_v3_layer_512.png','bb-real-matrix/B01-essential.png','bb-real-matrix/B01-opening.png'),('B02','BB_B02_layer_512.png','bb-real-matrix/B02-essential.png','bb-real-matrix/B02-opening.png'),('B03','BB_B03_layer_512_v2.png','bb-real-matrix/B03-essential.png','bb-real-matrix/B03-opening.png'),('B04','bb-b04-refined/B04-layer.png','bb-b04-refined/B04-essential.png','bb-b04-refined/B04-opening.png'),('B05','bb-b05-pout/B05-layer.png','bb-b05-pout/B05-essential.png','bb-b05-pout/B05-opening.png'),('B06','bb-b06-v3/B06-layer.png','bb-b06-v3/essential.png','bb-b06-v3/opening.png'),('B07','bb-b07-compat/C_compact-layer.png',None,'bb-b07-compat/C_compact-opening.png')]
board=Image.new('RGB',(1024,4*540),'white'); draw=ImageDraw.Draw(board);board.paste(plain,(0,0));draw.text((12,515),'P04 seul',fill='black'); report=[{'mouth':None,**a}]
for i,(id,m,e,o) in enumerate(rows,1):
 mouth=Image.open(p/m).convert('RGBA'); essential=Image.open(p/e).convert('L') if e else support(mouth.getchannel('A')); opening=Image.open(p/o).convert('L');result,a=compose(base,mouth,essential,opening,{'beard':beard});result.save(out/f'P04-{id}.png'); x=(i%2)*512;y=(i//2)*540;board.paste(result,(x,y));draw.text((x+12,y+515),id,fill='black');report.append({'mouth':id,**a})
assert digest(bp)==sha
board.save(out/'matrix.png');(out/'audit.json').write_text(json.dumps({'base_sha256':sha,'size':SIZE,'placement':[189,220,w,h],'tests':report,'status':'exploratory'},indent=2));print(report)
