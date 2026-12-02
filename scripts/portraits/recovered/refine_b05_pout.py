from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from adaptive_compositor import compose,digest,support,SIZE
import json
p=Path('/mnt/data'); out=p/'bb-b05-pout';out.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'; sha=digest(bp);assert sha=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA');src=Image.open(p/'a_high_detail_comic_style_close_up_portrait_same.png').convert('RGBA').resize((1248,1248),Image.Resampling.LANCZOS)
# Trace actual lip silhouette using source crop coordinates, not procedural artwork.
pts=[(18,88),(25,74),(49,58),(72,40),(92,28),(110,23),(126,25),(140,30),(155,25),(174,23),(194,29),(216,44),(239,61),(259,77),(266,89),(254,84),(239,79),(225,81),(207,88),(188,94),(166,98),(142,99),(118,97),(94,94),(71,89),(50,83),(34,80)]
m=Image.new('L',src.size);ImageDraw.Draw(m).polygon([(x+470,y+630) for x,y in pts],fill=255)
box=(478,645,742,735); cut=src.crop(box);cut.putalpha(m.filter(ImageFilter.GaussianBlur(.8)).crop(box));sz=(153,52);xy=(550,650)
layer=Image.new('RGBA',base.size);layer.paste(cut.resize(sz,Image.Resampling.LANCZOS),xy);layer.save(out/'B05-native.png')
native=Image.alpha_composite(base,layer);native.save(out/'B05-native-assembly.png');assert all(not ImageChops.multiply(c,ImageChops.invert(support(layer.getchannel('A')))).getbbox() for c in ImageChops.difference(base,native).split())
base=base.resize(SIZE,Image.Resampling.LANCZOS);mouth=layer.resize(SIZE,Image.Resampling.LANCZOS);mouth.save(out/'B05-layer.png');essential=support(mouth.getchannel('A'));opening=Image.new('L',SIZE);essential.save(out/'B05-essential.png');opening.save(out/'B05-opening.png')
report=[]
for style in ('rase','trois-jours','courte','fournie'):
 hair={} if style=='rase' else {k:Image.open(p/'bb-real-matrix'/f'{style}-{k}.png').convert('RGBA') for k in ('beard','sideburns','mustache')}
 result,audit=compose(base,mouth,essential,opening,hair,{k:essential for k in hair if k!='mustache'});result.save(out/f'B05-{style}.png');report.append({'style':style,**audit})
assert digest(bp)==sha
(out/'audit.json').write_text(json.dumps({'base_sha256':sha,'results':report,'status':'exploratory'},indent=2));print(report)
board=Image.new('RGB',(1024,1024));
for i,s in enumerate(('rase','trois-jours','courte','fournie')):board.paste(Image.open(out/f'B05-{s}.png'),((i%2)*512,(i//2)*512))
board.save(out/'matrix.png')
