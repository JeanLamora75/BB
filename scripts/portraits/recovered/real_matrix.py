from pathlib import Path
from PIL import Image,ImageDraw,ImageChops
from adaptive_compositor import compose,split_hair,support,digest,SIZE
import json,sys
p=Path(sys.argv[1]) if len(sys.argv)>1 else Path('/mnt/data')
out=p/'bb-real-matrix';out.mkdir(exist_ok=True)
basepath=p/'ghostwriter_images/context/751c05d3-afa6-5c19-ae11-aed71709065e.png'
sha=digest(basepath);assert sha=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
base=Image.open(basepath).convert('RGBA').resize(SIZE,Image.Resampling.LANCZOS)
def poly(points):
 m=Image.new('L',SIZE);ImageDraw.Draw(m).polygon(points,fill=255);return m
def rect(box):
 m=Image.new('L',SIZE);ImageDraw.Draw(m).rectangle(box,fill=255);return m
mouths=[('B01','BB_B01_v3_layer_512.png',None,None),('B02','BB_B02_layer_512.png',None,None),('B03','BB_B03_layer_512_v2.png',[(210,254),(221,246),(242,249),(256,251),(275,248),(292,247),(300,254),(291,269),(280,284),(267,294),(246,294),(233,286),(220,270)],[(218,256),(237,258),(256,259),(277,258),(293,255),(286,268),(274,279),(259,284),(245,281),(231,273)]),('B04','BB_B04_layer_512.png',[(218,277),(226,264),(235,258),(245,260),(256,263),(270,260),(281,262),(292,277),(286,285),(274,290),(239,290),(226,285)],[(224,276),(233,267),(243,265),(256,268),(270,265),(280,268),(288,276),(279,280),(233,280)])]
hairs={'rase':{},}; report=[]
for name,file,y in [('trois-jours','BB_stubble_512.png',274),('courte','BB_beard_short_01_512.png',274),('fournie','BB_beard_full_v2_512.png',267)]:
 im=Image.open(p/file).convert('RGBA'); must=rect((221,0,290,y)); sides=ImageChops.multiply(ImageChops.invert(must),rect((0,0,511,250))); beard=ImageChops.invert(ImageChops.lighter(must,sides)); parts=split_hair(im,{'beard':beard,'mustache':must,'sideburns':sides}); hairs[name]=parts
 for slot,part in parts.items(): part.save(out/f'{name}-{slot}.png')
 recon=Image.new('RGBA',SIZE)
 for part in parts.values():recon.alpha_composite(part)
 # hidden RGB irrelevant: compare composited on original
 assert Image.alpha_composite(base,recon).tobytes()==Image.alpha_composite(base,im).tobytes()
canvas=Image.new('RGB',(4*512,4*540),'white'); draw=ImageDraw.Draw(canvas)
for i,(id,file,outline,inside) in enumerate(mouths):
 m=Image.open(p/file).convert('RGBA'); alpha=m.getchannel('A'); essential=support(alpha) if outline is None else ImageChops.multiply(poly(outline),support(alpha)); opening=Image.new('L',SIZE) if inside is None else ImageChops.multiply(poly(inside),alpha.point([0]*255+[255])); opening=ImageChops.darker(opening,essential)
 essential.save(out/f'{id}-essential.png');opening.save(out/f'{id}-opening.png')
 for j,(style,hair) in enumerate(hairs.items()):
  # Protect essential lip region for beard/favoris; moustache may cover upper lip except opening.
  clearance={slot:essential for slot in hair if slot!='mustache'}
  result,audit=compose(base,m,essential,opening,hair,clearance); result.save(out/f'{id}-{style}.png'); canvas.paste(result.convert('RGB'),(j*512,i*540));draw.text((j*512+12,i*540+515),f'{id} / {style}',fill='black');report.append({'mouth':id,'hair':style,**audit,'opening_pixels':opening.histogram()[255],'status':'exploratory'})
assert digest(basepath)==sha
canvas.save(p/'BB_matrice_adaptative.png');(out/'audit.json').write_text(json.dumps({'base_sha256':sha,'results':report,'limitations':'Masques et partitions manuels provisoires, non homologues. B04 source non corrigee.'},indent=2));print(len(report),sum(x['outside_changed'] for x in report))
