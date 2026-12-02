from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from adaptive_compositor import compose,digest,support,SIZE
import json
p=Path('/mnt/data'); out=p/'bb-b06-v3';out.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'; sha=digest(bp);assert sha=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA');src=Image.open(p/'a_detailed_comic_style_close_up_portrait_a_bald.png').convert('RGBA').resize((1248,1248),Image.Resampling.LANCZOS)
# Trace only the lips and commissures in the new artistic source.
pts=[(480,696),(480,687),(487,678),(497,678),(501,684),(520,680),(545,669),(568,660),(585,656),(601,657),(612,661),(630,657),(648,651),(671,651),(698,652),(721,646),(739,638),(748,631),(743,625),(751,625),(759,632),(764,642),(760,649),(752,643),(738,652),(721,670),(706,685),(690,699),(670,710),(647,716),(623,719),(596,721),(569,718),(544,714),(521,706),(502,698),(491,692)]
mask=Image.new('L',src.size);ImageDraw.Draw(mask).polygon(pts,fill=255);mask=mask.filter(ImageFilter.GaussianBlur(.9))
box=(474,619,770,728); cut=src.crop(box);cut.putalpha(mask.crop(box));cut=cut.resize((165,61),Image.Resampling.LANCZOS)
# Small alignment correction of component only, not the anatomical template.
cut=cut.rotate(-6,Image.Resampling.BICUBIC,expand=True)
layer=Image.new('RGBA',base.size);layer.paste(cut,(round(627-cut.width/2),round(674-cut.height/2)));layer.save(out/'native-layer.png')
native=Image.alpha_composite(base,layer);native.save(out/'native-assembly.png');assert all(not ImageChops.multiply(c,ImageChops.invert(support(layer.getchannel('A')))).getbbox() for c in ImageChops.difference(base,native).split())
base=base.resize(SIZE,Image.Resampling.LANCZOS); mouth=layer.resize(SIZE,Image.Resampling.LANCZOS); mouth.save(out/'B06-layer.png');essential=support(mouth.getchannel('A'));opening=Image.new('L',SIZE);essential.save(out/'essential.png');opening.save(out/'opening.png')
report=[];board=Image.new('RGB',(1024,1024))
for i,style in enumerate(('rase','trois-jours','courte','fournie')):
 hair={} if style=='rase' else {k:Image.open(p/'bb-real-matrix'/f'{style}-{k}.png').convert('RGBA') for k in ('beard','sideburns','mustache')}
 result,audit=compose(base,mouth,essential,opening,hair,{k:essential for k in hair if k!='mustache'});result.save(out/f'B06-{style}.png');board.paste(result,((i%2)*512,(i//2)*512));report.append({'style':style,**audit})
assert digest(bp)==sha
board.save(out/'matrix.png');(out/'audit.json').write_text(json.dumps({'base_sha256':sha,'rotation_degrees_clockwise':6,'results':report,'status':'exploratory'},indent=2));print(report)
