from pathlib import Path
from PIL import Image, ImageDraw, ImageChops, ImageFilter
from adaptive_compositor import compose, digest, support, SIZE
import json, sys
p=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/mnt/data')
out=p/'bb-b04-refined'; out.mkdir(exist_ok=True)
bp=p/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'
sp=p/'grimace_aux_dents_serrées.png'
sha=digest(bp); assert sha=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(bp).convert('RGBA'); src=Image.open(sp).convert('RGBA'); assert base.size==src.size==(1254,1254)
# Contour relevé sur le détail source, coordonnées relatives au crop (510,600).
outline=[(29,82),(35,68),(47,53),(59,42),(72,36),(85,35),(98,38),(112,43),(119,44),(132,39),(145,36),(158,35),(171,39),(184,47),(195,60),(203,72),(207,82),(202,91),(194,99),(183,106),(169,111),(151,114),(133,113),(116,112),(99,113),(83,114),(67,111),(53,106),(42,99),(35,91)]
inside=[(32,82),(43,68),(54,57),(68,51),(82,50),(98,55),(115,58),(133,55),(150,50),(164,51),(178,56),(189,66),(202,82),(191,85),(174,89),(154,89),(135,88),(115,87),(95,89),(76,89),(59,88),(43,85)]
def polygon(points):
 m=Image.new('L',base.size);ImageDraw.Draw(m).polygon([(x+510,y+600) for x,y in points],fill=255);return m
mask=polygon(outline).filter(ImageFilter.GaussianBlur(.65)); layer=src.copy();layer.putalpha(mask);layer.save(out/'B04-native.png')
base_native=Image.alpha_composite(base,layer);base_native.save(out/'B04-native-assembly.png')
for c in ImageChops.difference(base,base_native).split(): assert not ImageChops.multiply(c,ImageChops.invert(support(mask))).getbbox()
base=base.resize(SIZE,Image.Resampling.LANCZOS); mouth=layer.resize(SIZE,Image.Resampling.LANCZOS);mouth.save(out/'B04-layer.png')
essential=support(mouth.getchannel('A'));opening=polygon(inside).resize(SIZE,Image.Resampling.NEAREST);opening=ImageChops.multiply(opening,mouth.getchannel('A').point([0]*255+[255]));essential.save(out/'B04-essential.png');opening.save(out/'B04-opening.png')
report=[];canvas=Image.new('RGB',(2048,540),'white');d=ImageDraw.Draw(canvas)
for i,style in enumerate(('rase','trois-jours','courte','fournie')):
 hair={} if style=='rase' else {k:Image.open(p/'bb-real-matrix'/f'{style}-{k}.png').convert('RGBA') for k in ('beard','sideburns','mustache')}
 result,audit=compose(base,mouth,essential,opening,hair,{k:essential for k in hair if k!='mustache'})
 result.save(out/f'B04-{style}.png');canvas.paste(result.convert('RGB'),(i*512,0));d.text((i*512+10,516),style,fill='black');report.append({'style':style,**audit})
assert digest(bp)==sha
canvas.save(p/'BB_B04_refined_matrix.png');(out/'audit.json').write_text(json.dumps({'base_sha256':sha,'native_outside_pixels':support(mask).histogram()[0],'alpha_pixels':essential.histogram()[255],'opening_pixels':opening.histogram()[255],'results':report,'status':'exploratory'},indent=2)); print(report,essential.histogram()[255])
