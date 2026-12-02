from pathlib import Path
from PIL import Image, ImageDraw, ImageChops
from adaptive_compositor import compose,digest,support,SIZE
import json
p=Path('/mnt/data'); out=p/'bb-b07-compat';out.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'; sha=digest(bp);assert sha=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA').resize(SIZE,Image.Resampling.LANCZOS)
styles=('rase','trois-jours','courte','fournie'); report=[]
board=Image.new('RGB',(1024,1024))
for j,(name,poly,inner) in enumerate([
('C_compact',[(222,258),(225,252),(232,246),(245,242),(260,242),(277,245),(285,251),(289,258),(287,268),(279,277),(265,282),(247,282),(233,278),(226,271)],[(225,258),(232,249),(241,246),(274,246),(282,250),(286,258),(283,266),(274,272),(238,272),(230,267)]),
('D_missing',[(221,257),(228,249),(240,243),(255,241),(270,242),(282,247),(289,255),(289,265),(281,276),(269,283),(247,283),(233,278),(225,270)],[(224,257),(232,248),(244,243),(267,243),(280,248),(287,256),(283,266),(274,275),(239,275),(230,269)])]):
    src=Image.open(p/'bb-b07-try2'/f'{name}-layer.png').convert('RGBA')
    mask=Image.new('L',SIZE);ImageDraw.Draw(mask).polygon(poly,fill=255)
    src.putalpha(ImageChops.multiply(src.getchannel('A'),mask))
    op=Image.new('L',SIZE);ImageDraw.Draw(op).polygon(inner,fill=255)
    box=(219,240,292,285); size=(48,30); xy=(232,260)
    layer=Image.new('RGBA',SIZE);layer.paste(src.crop(box).resize(size,Image.Resampling.LANCZOS),xy)
    opening=Image.new('L',SIZE);opening.paste(op.crop(box).resize(size,Image.Resampling.NEAREST),xy)
    opening=ImageChops.multiply(opening,layer.getchannel('A').point([0]*255+[255]))
    essential=support(layer.getchannel('A'));layer.save(out/f'{name}-layer.png');opening.save(out/f'{name}-opening.png')
    for i,style in enumerate(styles):
        hair={} if style=='rase' else {k:Image.open(p/'bb-real-matrix'/f'{style}-{k}.png').convert('RGBA') for k in ('beard','sideburns','mustache')}
        result,audit=compose(base,layer,essential,opening,hair)
        result.save(out/f'{name}-{style}.png');board.paste(result,((i%2)*512,(i//2)*512));report.append({'variant':name,'style':style,**audit})
    board.save(out/f'{name}-matrix.png')
assert digest(bp)==sha
(out/'audit.json').write_text(json.dumps({'base_sha256':sha,'status':'exploratory','results':report},indent=2));print(report)
