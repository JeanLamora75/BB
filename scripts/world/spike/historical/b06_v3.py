from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont,ImageEnhance,ImageChops,ImageFilter
import csv,hashlib,xml.etree.ElementTree as ET, re,struct,io,json,copy
import cairosvg
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
P=Path('/mnt/data'); src=P/'WL03-1b-regions.svg'; before=hashlib.sha256(src.read_bytes()).hexdigest(); ns='{http://www.w3.org/2000/svg}'
root=ET.parse(src).getroot(); groups=[g for g in root if g.get('id','').startswith('region-R')]; expected=[2898810283,2493773268,3380306503,572122491,2705599208,3261095791,2329456177,4101061561,780661912,4278483138,2847444602,2145815493]; hashes=[]; polys=[]; count=vertices=0
for g in groups:
 h=2166136261; pp=[]
 def put(v):
  global h
  h=((h^v)*16777619)&0xffffffff
 for p in g.findall(ns+'path'):
  count+=1; rings=[]
  for ring in re.split(r'M\s*',p.get('d'))[1:]:
   coords=[tuple(map(float,a)) for a in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',ring)]; rings.append(coords); vertices+=len(coords)
   for xy in coords:
    for n in xy:
     for b in struct.pack('>d',n):put(b)
   put(249)
  put(250);pp.append(Polygon(rings[0],rings[1:]))
 hashes.append(h);polys.append(unary_union(pp))
assert hashes==expected and count==222 and vertices==8305
rows={r['id']:r for r in csv.DictReader(open(P/'WL03-B06-audit.csv'))}; assert len(rows)==32
for r in rows.values():assert hashlib.sha256((P/r['source']).read_bytes()).hexdigest()==r['sha256'],r['id']
S=2; W,H=1448*S,1086*S; top=126; bottom=88
used=set()
def asset(k):
 used.add(k); return Image.open(P/rows[k]['source']).convert('RGBA')
def texture(k,size,scale=1):
 a=asset(k).convert('RGB'); return ImageOps.fit(a,size,method=Image.Resampling.LANCZOS)
def render_elements(elements):
 r=ET.Element(ns+'svg',{'viewBox':'0 0 1448 1086','width':str(W),'height':str(H)})
 for e in elements:r.append(copy.deepcopy(e))
 return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r),output_width=W,output_height=H))).convert('RGBA')
# All geography is rendered from original paths plus the existing exact union underlay.
masks=[]
for g in groups:
 q=copy.deepcopy(g);q.set('fill','#ffffff');masks.append(render_elements([q]).getchannel('A'))
land=Image.new('L',(W,H));
for m in masks:land=ImageChops.lighter(land,m)
# Ocean at reduced motif scale using mirrored original texture, avoiding hard tile joints.
a=asset('B01-O01').convert('RGB');a=a.resize((W//2,H//2),Image.Resampling.LANCZOS); ocean=Image.new('RGB',(W,H));
for j in range(2):
 for i in range(2):
  t=ImageOps.mirror(a) if i else a
  if j:t=ImageOps.flip(t)
  ocean.paste(t,(i*W//2,j*H//2))
ocean=ImageEnhance.Contrast(ocean).enhance(.62);ocean=Image.blend(ocean,Image.new('RGB',(W,H),'#285964'),.32)
mapim=ocean.convert('RGBA');paper=texture('B01-P01',(W,H)); paper=ImageEnhance.Contrast(paper).enhance(.72)
active={0,1,3,4,5,7}; colors=['#b5b36c','#d4a46b','#b9ac92','#e3c17b','#cc925d','#9eae89','#b9ac92','#c4bc73','#b9ac92','#b9ac92','#b9ac92','#b9ac92']
for i,m in enumerate(masks):
 tex=ImageOps.colorize(ImageOps.grayscale(paper),'#483522',colors[i],mid=colors[i],midpoint=175); tex=Image.blend(tex,Image.new('RGB',(W,H),colors[i]),.16);mapim.paste(tex,(0,0),m)
# Decorative positions are explicitly illustrative; all ink is masked to the owning region.
placements=[(0,'B02-M04',205,175,125),(0,'B02-M02',245,285,88),(0,'B03-F04',170,215,88),(0,'B03-F03',195,415,88),(1,'B02-M05',373,163,145),(1,'B02-M04',390,231,155),(1,'B02-M03',390,320,128),(1,'B02-M02',389,379,102),(1,'B03-F04',456,263,60),(2,'B02-M06',380,480,112),(2,'B02-M07',334,555,80),(3,'B02-M07',615,197,105),(3,'B03-F03',604,392,86),(4,'B02-M06',537,559,97),(4,'B03-F05',779,606,106),(4,'B03-F03',675,689,72),(5,'B03-F05',782,126,118),(5,'B03-F04',843,260,90),(5,'B03-F03',953,334,82),(6,'B02-M07',760,449,100),(6,'B03-F07',865,492,112),(7,'B03-F05',991,504,105),(7,'B03-F03',1081,624,82),(7,'B03-F04',1014,575,68),(8,'B02-M03',1090,369,106),(8,'B03-F05',1135,426,110),(9,'B02-M02',1260,128,100),(9,'B03-F05',1177,221,90),(10,'B02-M05',275,790,119),(10,'B02-M04',309,864,110),(11,'B02-M01',1326,951,42)]
placements += [(0,'B03-F04',154,174,74),(0,'B03-F03',167,382,76),(1,'B02-M04',365,199,135),(1,'B02-M03',395,280,123),(1,'B02-M02',375,350,105),(5,'B03-F05',800,160,103),(7,'B03-F03',1017,538,87),(8,'B03-F03',1120,405,85),(9,'B03-F04',1205,171,68),(10,'B02-M03',297,837,100)]
placements.sort(key=lambda t:(t[0],t[3]))
def crop(k):
 a=asset(k);box=a.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox();return a.crop(box)
def stamp(k,x,y,width,region=None,muted=False):
 a=crop(k);a=a.resize((round(width*S),round(a.height*width*S/a.width)),Image.Resampling.LANCZOS)
 if region is not None and not muted:
  alpha=a.getchannel('A'); rgb=ImageEnhance.Color(a.convert('RGB')).enhance(.78); rgb=Image.blend(rgb,Image.new('RGB',a.size,colors[region]),.13); a=rgb.convert('RGBA');a.putalpha(alpha.point(lambda v:round(v*.94)))
 if muted:
  alpha=a.getchannel('A').point(lambda v:round(v*.64)); a=ImageOps.colorize(ImageOps.grayscale(a),'#54483b','#c8b99a').convert('RGBA');a.putalpha(alpha)
 pos=(round(x*S-a.width/2),round(y*S-a.height/2));layer=Image.new('RGBA',(W,H));layer.alpha_composite(a,pos)
 if region is not None:layer.putalpha(ImageChops.multiply(layer.getchannel('A'),masks[region]))
 else:layer.putalpha(ImageChops.multiply(layer.getchannel('A'),ImageChops.invert(land)))
 mapim.alpha_composite(layer)
for i,k,x,y,w in placements:stamp(k,x,y,w,i,i not in active)
# Outline from validated region union, no state boundaries.
outline=copy.deepcopy(next(g for g in root if g.get('id')=='region-outlines'));outline.set('stroke','#29271f');outline.set('stroke-width','2.7');mapim.alpha_composite(render_elements([outline]))
for k,x,y,w in [('B05-O01',130,640,145),('B05-O02',720,881,157),('B05-O03',1330,620,130)]:stamp(k,x,y,w)
# Actual approved metal cartouche and padlock, text separate from asset.
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'; font=ImageFont.truetype(fontpath,36); small=ImageFont.truetype(fontpath,26); titlefont=ImageFont.truetype(fontpath,54)
names=['Pacifique','Rocheuses','Sud-Ouest','Grandes Plaines','Golfe du Mexique','Grands Lacs','Centre-Est','Sud-Est','Atlantique central','Nord-Est','Alaska','Hawaï']; labels=[(205,322),(408,233),(348,519),(623,300),(575,610),(853,187),(809,451),(1042,560),(1162,380),(1247,196),(277,812),(1300,963)]
plaque=crop('B05-O07'); lock=crop('B05-O08');d=ImageDraw.Draw(mapim)
for i,(name,(x,y)) in enumerate(zip(names,labels)):
 locked=i not in active; tw=d.textlength(name,font=font); ww=max(190,int(tw)+94+(52 if locked else 0));hh=94
 a=plaque.resize((ww,hh),Image.Resampling.LANCZOS);alpha=a.getchannel('A');a=ImageOps.colorize(ImageOps.grayscale(a),'#382617','#f6d590' if not locked else '#b9b1a3').convert('RGBA');a.putalpha(alpha);px=x*S-ww//2;py=y*S-hh//2;mapim.alpha_composite(a,(px,py))
 if locked:
  l=lock.resize((44,60),Image.Resampling.LANCZOS); la=l.getchannel('A'); halo=la.filter(ImageFilter.MaxFilter(7)); sh=Image.new('RGBA',l.size,'#f3d9a1');sh.putalpha(halo);mapim.alpha_composite(sh,(px+22,py+17));mapim.alpha_composite(l,(px+22,py+17))
 d.text((x*S+(24 if locked else 0),y*S),name,font=font,anchor='mm',fill='#fff5d8',stroke_width=2,stroke_fill='#21180f')
canvas=texture('B01-P01',(W,H+top+bottom)).convert('RGBA');canvas.alpha_composite(mapim,(0,top));d=ImageDraw.Draw(canvas);d.rectangle((2,top,W-3,top+H-1),outline='#30251d',width=5);d.text((46,top//2),'BB WORLD LAB — Carte du monde',font=titlefont,anchor='lm',fill='#39271c');d.text((W-45,top//2),'6 / 12 régions accessibles',font=font,anchor='rm',fill='#39271c');d.text((42,top+H+bottom//2),'B06-V3 • Simulation intermédiaire • Reliefs décoratifs indicatifs',font=small,anchor='lm',fill='#39271c');d.text((W-42,top+H+bottom//2),'Prototype artistique',font=small,anchor='rm',fill='#39271c')
assert hashlib.sha256(src.read_bytes()).hexdigest()==before
canvas.convert('RGB').save(P/'WL03-B06-V3-monde.png');canvas.resize((1448,(H+top+bottom)//2),Image.Resampling.LANCZOS).convert('RGB').save(P/'WL03-B06-V3-apercu.png')
report={'source_commit':'4fdc0dea347963b810c256acf9357074cbc74398','source_blob':'bfbb99474943bd144cf90d0a69814dfd9a62683f','local_svg_sha256_before_after':before,'surfaces':count,'vertices':vertices,'region_hashes_local':hashes,'region_hashes_github':expected,'match':hashes==expected,'assets_checked_against_audit':len(rows),'assets_used':sorted(used),'excluded':['B03-F06','B03-F08'],'active_regions':[f'R{i+1:02}' for i in sorted(active)],'decorative_placements':placements,'dimensions':canvas.size,'certification':'exploratory; not BB-GFX V2 certified','method':'Pillow composition; CairoSVG rasterization of unchanged vector masks; no generative imagery in this pass','source_verification':'regional fingerprints compared to W05 values retrieved in B06-V2' }
(P/'WL03-B06-V3-controle.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));print(report['dimensions'],count,vertices,len(used))
