from pathlib import Path
from PIL import Image, ImageDraw
from adaptive_compositor import compose,digest,support,SIZE
import json
p=Path('/mnt/data'); out=p/'bb-p06-v2';out.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'; sha=digest(bp);assert sha=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA').resize(SIZE,Image.Resampling.LANCZOS)
src=Image.open(p/'a_high_detail_illustrated_moustache_on_a_transpare.png').convert('RGBA');src.putalpha(src.getchannel('A').point([0 if i<=16 else i for i in range(256)]));crop=src.crop(src.getchannel('A').getbbox());w=80;h=round(crop.height*w/crop.width);piece=crop.resize((w,h),Image.Resampling.LANCZOS);mustache=Image.new('RGBA',SIZE);mustache.paste(piece,(216,248));mustache.save(out/'P06-layer.png')
rows=[('B01','BB_B01_v3_layer_512.png','bb-real-matrix/B01-essential.png','bb-real-matrix/B01-opening.png'),('B02','BB_B02_layer_512.png','bb-real-matrix/B02-essential.png','bb-real-matrix/B02-opening.png'),('B03','BB_B03_layer_512_v2.png','bb-real-matrix/B03-essential.png','bb-real-matrix/B03-opening.png'),('B04','bb-b04-refined/B04-layer.png','bb-b04-refined/B04-essential.png','bb-b04-refined/B04-opening.png'),('B05','bb-b05-pout/B05-layer.png','bb-b05-pout/B05-essential.png','bb-b05-pout/B05-opening.png'),('B06','bb-b06-v3/B06-layer.png','bb-b06-v3/essential.png','bb-b06-v3/opening.png'),('B07','bb-b07-compat/C_compact-layer.png',None,'bb-b07-compat/C_compact-opening.png')]
report=[]; board=Image.new('RGB',(1024,4*540),'white');d=ImageDraw.Draw(board)
empty=Image.new('RGBA',SIZE);zero=Image.new('L',SIZE)
plain,a=compose(base,empty,zero,zero,{'mustache':mustache});plain.save(out/'P06-seule.png');board.paste(plain,(0,0));d.text((12,515),'P06 seule',fill='black');report.append({'mouth':None,**a})
for i,(id,m,e,o) in enumerate(rows,1):
 mouth=Image.open(p/m).convert('RGBA'); essential=Image.open(p/e).convert('L') if e else support(mouth.getchannel('A'));opening=Image.open(p/o).convert('L');result,a=compose(base,mouth,essential,opening,{'mustache':mustache});result.save(out/f'P06-{id}.png');x=i%2*512;y=i//2*540;board.paste(result,(x,y));d.text((x+12,y+515),id,fill='black');report.append({'mouth':id,**a})
 if id in ('B01','B07'):
  for b,bpath in [('P04','bb-p04/P04-layer.png'),('P05','bb-p05-corrected/P05-layer.png')]:
   result,a=compose(base,mouth,essential,opening,{'mustache':mustache,'beard':Image.open(p/bpath).convert('RGBA')});result.save(out/f'P06-{b}-{id}.png');report.append({'mouth':id,'beard':b,**a})
assert digest(bp)==sha
board.save(out/'matrix.png');(out/'audit.json').write_text(json.dumps({'base_sha256':sha,'placement':[216,248,w,h],'tests':report,'status':'exploratory'},indent=2));print(report)
