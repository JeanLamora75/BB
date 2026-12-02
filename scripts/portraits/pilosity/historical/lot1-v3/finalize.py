from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageFilter
import argparse,hashlib,json
from adaptive_v2 import compose,support,equal_inside
p=argparse.ArgumentParser();p.add_argument('assets',type=Path);p.add_argument('b03',type=Path);p.add_argument('profiles',type=Path);p.add_argument('--output',type=Path,default=Path(__file__).parent);a=p.parse_args(); A=a.assets; O=a.output; O.mkdir(parents=True,exist_ok=True); M=O/'masks';M.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest(); sources={}
def load(p): sources[p]=sha(p);return Image.open(p).copy()
def poly(coords):
 m=Image.new('L',(512,512));ImageDraw.Draw(m).polygon(coords,fill=255);return m
# Manually traced candidate outlines in native 512 coordinate system, based on the actual mouth grid. Conservative margins; no semantic certification.
P={1:[(226,274),(245,264),(255,263),(274,269),(285,275),(270,282),(250,283),(235,280)],2:[(222,269),(241,272),(257,267),(273,271),(291,265),(289,273),(272,281),(251,283),(234,277)],3:[(214,255),(230,259),(250,255),(267,255),(285,259),(298,254),(296,265),(285,279),(270,293),(252,296),(239,288),(225,271)],4:[(217,276),(228,260),(244,257),(256,261),(274,257),(287,263),(296,277),(284,289),(258,292),(235,290)],5:[(224,279),(238,267),(250,264),(265,266),(278,272),(288,282),(275,279),(257,284),(239,282)],6:[(221,274),(237,275),(253,270),(269,271),(285,267),(292,264),(290,272),(276,279),(256,282),(239,280)],7:[(224,260),(231,242),(241,234),(254,238),(274,232),(283,238),(288,259),(283,280),(276,300),(263,305),(245,305),(235,294)],8:[(226,274),(239,266),(250,263),(259,266),(268,263),(285,274),(277,284),(260,291),(243,286)],9:[(223,279),(238,272),(249,268),(259,269),(271,271),(289,280),(277,279),(260,280),(244,280)],10:[(225,275),(241,264),(252,261),(263,264),(274,267),(287,275),(275,285),(256,291),(242,286)]}
# Revised opening contours preserve teeth and tongue including B07 lower teeth.
Q={3:[(220,262),(238,264),(255,265),(277,264),(293,260),(285,272),(274,283),(255,286),(239,280),(228,272)],4:[(220,275),(231,264),(244,262),(256,265),(272,262),(285,265),(293,276),(279,283),(238,283)],7:[(230,260),(236,247),(247,244),(258,246),(274,242),(282,249),(282,267),(276,282),(270,294),(247,294),(238,282),(231,269)],8:[(228,274),(243,272),(256,271),(272,272),(284,274),(273,280),(255,283),(240,280)],10:[(228,276),(244,272),(256,270),(273,272),(284,276),(274,282),(256,285),(241,282)]}
bp=A/'base/human-male-base-original.png';base=load(bp);assert sources[bp]=='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844';base=base.resize((512,512),Image.Resampling.LANCZOS)
for group,id in [('eyes','E01'),('eyebrows','S01')]:base.alpha_composite(load(A/f'parts/{group}/{id}-layer.png'))
profiles=json.loads((a.profiles/'audit.json').read_text()); mouths={}; noses={}; details=[]
sheet=Image.new('RGB',(1000,460),'#e9e9e9');d=ImageDraw.Draw(sheet)
for i in range(1,11):
 k=f'B{i:02}'; im=load(a.b03 if i==3 else A/f'parts/mouths/{k}-layer.png'); sup=support(im.getchannel('A')); opening=ImageChops.multiply(poly(Q[i]),sup) if i in Q else Image.new('L',(512,512)); essential=ImageChops.multiply(ImageChops.lighter(poly(P[i]).filter(ImageFilter.MaxFilter(3)),opening),sup); essential=ImageChops.lighter(essential,opening)
 # Full opening blocked; surrounding lip zone fades gradually, inside essential only.
 clearance=ImageChops.multiply(essential.filter(ImageFilter.GaussianBlur(1.4)).point(lambda v:round(v*.80)),essential)
 for name,m in [('essential',essential),('opening',opening),('clearance',clearance)]:m.save(M/f'{k}-{name}.png')
 mouths[k]=(im,essential,opening,clearance);details.append({'id':k,'source_sha256':sha(a.b03 if i==3 else A/f'parts/mouths/{k}-layer.png'),'anchors':profiles['mouths'][i-1]['anchors'],'support_pixels':sup.histogram()[255],'essential_pixels':essential.histogram()[255],'opening_pixels':opening.histogram()[255],'status':'candidate'})
 preview=Image.new('RGBA',(512,512),'#aaa');preview.alpha_composite(im)
 for mask,col in [(essential,(60,200,80)),(opening,(0,130,255))]:
  over=Image.new('RGBA',(512,512),(*col,0));over.putalpha(mask.point(lambda v:v*95//255));preview.alpha_composite(over)
 x=(i-1)%5*200;y=(i-1)//5*230;sheet.paste(preview.crop((210,230,310,310)).resize((200,160)),(x,y+20));d.text((x+5,y+4),k+' - vert essentiel / bleu ouverture',fill='black')
sheet.save(O/'levres.png')
ns=Image.new('RGB',(1000,440),'#e9e9e9'); nd=ImageDraw.Draw(ns)
for i in range(1,11):
 k=f'N{i:02}'; im=load(A/f'parts/noses/{k}-layer.png');mask=support(im.getchannel('A'));mask.save(M/f'{k}-protection.png');noses[k]=(im,mask);preview=Image.new('RGBA',(512,512),'#aaa');preview.alpha_composite(im);ov=Image.new('RGBA',(512,512),(0,140,255,0));ov.putalpha(mask.point(lambda v:v*95//255));preview.alpha_composite(ov);x=(i-1)%5*200;y=(i-1)//5*220;ns.paste(preview.crop((215,190,295,270)).resize((180,180)),(x+10,y+20));nd.text((x+8,y+5),k+' - protection conservatrice',fill='black')
ns.save(O/'nez.png')
# Guide zones only: not used to crop or deform artwork. Image-left/right.
zones={'favori-gauche':[(185,211),(207,213),(213,249),(203,271),(188,262)],'favori-droit':[(305,213),(327,211),(324,262),(309,271),(299,249)],'raccord-gauche':[(191,250),(211,245),(225,274),(215,290),(200,278)],'raccord-droit':[(301,245),(321,250),(312,278),(297,290),(287,274)]}
vis=base.copy()
for (name,coords),col in zip(zones.items(),[(0,155,255),(0,155,255),(255,150,0),(255,150,0)]):
 m=poly(coords);m.save(M/f'{name}.png');ov=Image.new('RGBA',(512,512),(*col,0));ov.putalpha(m.point(lambda v:v*115//255));vis.alpha_composite(ov)
vis.save(O/'favoris.png')
styles=[('rase',{})]+[(q.stem,{'historical-fused':load(q)}) for q in sorted((A/'parts/facial-hair/historical/v3').glob('*.png'))]; assert len(styles)==14
rows=[]; comp=Image.new('RGB',(900,810),'#e9e9e9');cd=ImageDraw.Draw(comp)
for nk,(nose,nmask) in noses.items():
 face=base.copy();face.alpha_composite(nose)
 for bk,(mouth,ess,op,clear) in mouths.items():
  for name,hair in styles:
   out,au=compose(face,mouth,ess,op,hair,nmask,{'historical-fused':clear} if hair else {},exploratory=True);rows.append({'nose':nk,'mouth':bk,'style':name,**au})
   if nk in ('N01','N07','N10') and bk in ('B03','B07','B10') and name=='courte':
    x=('N01','N07','N10').index(nk)*300;y=('B03','B07','B10').index(bk)*270;comp.paste(out.crop((165,195,347,357)).resize((270,240)),(x+15,y+20));cd.text((x+15,y+4),f'{nk} / {bk} / barbe historique',fill='black')
assert len(rows)==1400 and all(sha(q)==h for q,h in sources.items());comp.save(O/'essais.png');(O/'audit.json').write_text(json.dumps({'scope':'exploratory; historical fused assets; manually traced candidate lip masks; conservative full-alpha nose protection; guide zones not runtime masks; no artistic homologation','source_sha256':{str(q):h for q,h in sources.items()},'mouth_profiles':details,'sideburn_zones':zones,'tests':rows},indent=2));print('PASS',len(rows),'masks',len(list(M.glob('*.png'))),'sources',len(sources),'protected changed',sum(r['protected_changed'] for r in rows))
