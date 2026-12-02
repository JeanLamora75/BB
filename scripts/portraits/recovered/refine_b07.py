from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from adaptive_compositor import compose,digest,support,SIZE
import json
p=Path('/mnt/data'); out=p/'bb-b07';out.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'; sha=digest(bp);assert sha=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA');src=Image.open(p/'a_clean_png_style_comic_illustration_on_a_transpar.png').convert('RGBA')
# Détourage manuel de l'illustration, sans son halo périphérique.
outer=[(436,420),(442,351),(462,280),(492,218),(520,171),(548,146),(580,130),(614,121),(646,127),(690,149),(724,158),(768,160),(807,151),(855,129),(901,105),(940,98),(974,104),(1001,122),(1023,157),(1042,207),(1059,270),(1077,345),(1087,419),(1086,471),(1073,515),(1051,569),(1027,638),(1001,708),(972,773),(946,821),(919,849),(884,863),(851,863),(807,853),(768,849),(728,857),(684,870),(645,870),(606,860),(574,839),(545,809),(519,767),(499,712),(480,646),(463,578),(447,514),(437,469)]
inner=[(470,468),(486,418),(510,352),(540,290),(574,253),(609,233),(647,229),(691,237),(731,247),(770,245),(815,235),(856,218),(896,211),(932,209),(962,223),(988,256),(1009,303),(1025,355),(1040,411),(1053,463),(1040,505),(1016,556),(991,614),(961,667),(928,704),(892,729),(850,738),(795,741),(741,742),(685,737),(640,725),(601,700),(570,663),(542,614),(515,551),(489,501)]
box=(430,94,1092,879); scale=.218; size=tuple(round(v*scale) for v in (box[2]-box[0],box[3]-box[1])); pos=(627-size[0]//2,662-size[1]//2)
def polygon(pts):
 m=Image.new('L',src.size);ImageDraw.Draw(m).polygon(pts,fill=255);return m
mask=polygon(outer).filter(ImageFilter.GaussianBlur(1.0)); cut=src.crop(box);cut.putalpha(ImageChops.multiply(cut.getchannel('A'),mask.crop(box)));cut=cut.resize(size,Image.Resampling.LANCZOS)
layer=Image.new('RGBA',base.size);layer.paste(cut,pos);layer.save(out/'native-layer.png');native=Image.alpha_composite(base,layer);native.save(out/'native-assembly.png')
assert all(not ImageChops.multiply(c,ImageChops.invert(support(layer.getchannel('A')))).getbbox() for c in ImageChops.difference(base,native).split())
opening_native=Image.new('L',base.size);opening_native.paste(polygon(inner).crop(box).resize(size,Image.Resampling.NEAREST),pos)
base512=base.resize(SIZE,Image.Resampling.LANCZOS);mouth=layer.resize(SIZE,Image.Resampling.LANCZOS);mouth.save(out/'B07-layer.png');essential=support(mouth.getchannel('A'));opening=ImageChops.multiply(opening_native.resize(SIZE,Image.Resampling.NEAREST),mouth.getchannel('A').point([0]*255+[255]));essential.save(out/'essential.png');opening.save(out/'opening.png')
board=Image.new('RGB',(1024,1024));report=[]
for i,style in enumerate(('rase','trois-jours','courte','fournie')):
 hair={} if style=='rase' else {k:Image.open(p/'bb-real-matrix'/f'{style}-{k}.png').convert('RGBA') for k in ('beard','sideburns','mustache')}
 result,audit=compose(base512,mouth,essential,opening,hair,{k:essential for k in hair if k!='mustache'});result.save(out/f'B07-{style}.png');board.paste(result,((i%2)*512,(i//2)*512));report.append({'style':style,**audit})
assert digest(bp)==sha
board.save(out/'matrix.png');(out/'audit.json').write_text(json.dumps({'base_sha256':sha,'scale':scale,'opening_pixels':opening.histogram()[255],'results':report,'status':'exploratory'},indent=2));print(report)
