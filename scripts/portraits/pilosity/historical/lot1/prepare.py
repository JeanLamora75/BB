from pathlib import Path
from PIL import Image, ImageDraw, ImageChops
import hashlib,json,argparse
p=argparse.ArgumentParser();p.add_argument('assets',type=Path);p.add_argument('--b03',type=Path);p.add_argument('--output',type=Path,default=Path(__file__).parent);args=p.parse_args(); A=args.assets; O=args.output; O.mkdir(parents=True,exist_ok=True)
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
bp=A/'base/human-male-base-original.png'; expected='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'; assert sha(bp)==expected
base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
# Hand-marked candidate polygons in the common 512 canvas. Closed mouths have no cavity.
polys={3:[(220,262),(235,264),(254,265),(276,264),(291,260),(285,273),(274,281),(255,286),(239,281),(228,273)],4:[(222,275),(229,266),(240,263),(253,266),(269,263),(281,265),(290,275),(280,283),(235,282)],7:[(234,247),(244,245),(255,248),(271,243),(280,249),(282,267),(275,284),(269,291),(248,291),(237,280),(231,264)],8:[(229,274),(241,272),(255,273),(273,272),(282,274),(274,281),(255,283),(239,280)],10:[(230,276),(243,272),(255,272),(271,273),(283,276),(273,281),(255,285),(241,281)]}
anchors={1:[(255,274),(226,276),(284,276),(255,267),(255,283)],2:[(256,274),(224,271),(291,269),(256,269),(256,284)],3:[(255,275),(219,262),(292,260),(255,259),(255,296)],4:[(256,275),(218,277),(295,276),(256,260),(256,291)],5:[(256,275),(225,282),(286,281),(256,267),(256,286)],6:[(256,275),(223,274),(290,268),(256,269),(256,285)],7:[(256,269),(225,262),(287,262),(256,239),(256,305)],8:[(256,275),(227,274),(285,274),(256,264),(256,291)],9:[(256,277),(225,280),(287,280),(256,270),(256,282)],10:[(256,276),(226,276),(286,276),(256,262),(256,291)]}
keys=['mouth-center','mouth-corner-image-left','mouth-corner-image-right','lip-upper-center','lip-lower-center']; support=lambda a:a.point([0]+[255]*255)
maskdir=O/'masks'; maskdir.mkdir(exist_ok=True); rows=[]; sheet=Image.new('RGB',(1000,460),'#e9e9e9');d=ImageDraw.Draw(sheet)
for i in range(1,11):
 k=f'B{i:02}'; path=args.b03 if i==3 and args.b03 else A/f'parts/mouths/{k}-layer.png'; before=sha(path); im=Image.open(path); assert im.mode=='RGBA' and im.size==(512,512); a=im.getchannel('A'); essential=support(a); polygon=Image.new('L',im.size)
 if i in polys: ImageDraw.Draw(polygon).polygon(polys[i],fill=255)
 opening=ImageChops.multiply(polygon,essential); opaque=a.point([0]*255+[255]); strict=ImageChops.multiply(opening,opaque)
 for name,m in [('essential-candidate',essential),('opening-candidate',opening),('opening-strict-diagnostic',strict)]:m.save(maskdir/f'{k}-{name}.png')
 # Diagnostic: exact preservation of reference mouth on full candidate opening by alpha-only clipping of a synthetic occluder. Not an artistic beard.
 ref=base.copy(); ref.alpha_composite(im); occluder=Image.new('RGBA',im.size,(45,25,15,0)); box=Image.new('L',im.size);ImageDraw.Draw(box).rectangle((210,250,302,310),fill=255);occluder.putalpha(ImageChops.multiply(box,ImageChops.invert(opening))); result=ref.copy();result.alpha_composite(occluder)
 assert all(ImageChops.multiply(c,opening).getbbox() is None for c in ImageChops.difference(ref,result).split()); assert sha(path)==before
 rows.append(dict(id=k,source_sha256=before,anchors=dict(zip(keys,anchors[i])),opening_pixels=opening.histogram()[255],strict_pixels=strict.histogram()[255],nonopaque_opening_pixels=opening.histogram()[255]-strict.histogram()[255],protected_pixels_changed=0,status='candidate',essential_method='full source alpha support; semantic lip-only review pending'))
 crop=(210,230,310,310); preview=Image.new('RGBA',im.size,'#b7b7b7');preview.alpha_composite(im); overlay=Image.new('RGBA',im.size,(0,190,255,0));overlay.putalpha(opening.point(lambda v: v*100//255));preview.alpha_composite(overlay);x=(i-1)%5*200;y=(i-1)//5*230;sheet.paste(preview.crop(crop).resize((200,160)),(x,y+20));d.text((x+5,y+3),k+' - candidat',fill='black');d.text((x+5,y+184),f"Ouverture: {rows[-1]['opening_pixels']} px",fill='black');d.text((x+5,y+200),f"Non opaques: {rows[-1]['nonopaque_opening_pixels']}",fill='black')
assert sha(bp)==expected
sheet.save(O/'masques-ouverture.png');(O/'audit.json').write_text(json.dumps({'base_sha256':expected,'scope':'exploratory; no semantic homologation; synthetic occluder only; closed mouths assumed','mouths':rows},indent=2)); print([(r['id'],r['opening_pixels'],r['nonopaque_opening_pixels']) for r in rows])
