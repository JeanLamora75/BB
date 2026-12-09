from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont,ImageEnhance,ImageChops,ImageFilter
import csv,hashlib,xml.etree.ElementTree as ET,re,struct,io,json,copy
import cairosvg
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
P=Path('/mnt/data'); ns='{http://www.w3.org/2000/svg}'; src=P/'WL03-1b-regions.svg'; destsrc=P/'WL02-destinations-50.csv'; sh=lambda p:hashlib.sha256(p.read_bytes()).hexdigest(); before=sh(src); db=sh(destsrc)
g=ET.parse(src).getroot().find(ns+'g[@id="region-R01"]'); paths=g.findall(ns+'path'); h=2166136261; verts=0; shapes={}; territories={}
def put(v):
 global h
 h=((h^v)*16777619)&0xffffffff
for p in paths:
 rings=[]
 for ring in re.split(r'M\s*',p.get('d'))[1:]:
  xy=[tuple(map(float,a)) for a in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',ring)];rings.append(xy);verts+=len(xy)
  for pt in xy:
   for n in pt:
    for b in struct.pack('>d',n):put(b)
  put(249)
 put(250); poly=Polygon(rings[0],rings[1:]); t=p.get('data-territory');shapes[p.get('id')[8:]]=(t,poly);territories.setdefault(t,[]).append(poly)
assert h==2898810283 and len(paths)==30
rows={r['id']:r for r in csv.DictReader(open(P/'WL03-B06-audit.csv'))};assert len(rows)==32
for r in rows.values():assert sh(P/r['source'])==r['sha256']
dest=[r for r in csv.DictReader(open(destsrc)) if r['territoire'] in territories];assert len(dest)==6
for r in dest:
 pt=Point(float(r['x']),float(r['y'])); t,p=shapes[r['surface']];assert t==r['territoire'] and p.contains(pt) and sum(q.contains(pt) for _,q in shapes.values())==1
S=3; W,H=510*S,670*S; vb='-45 35 510 670'; top=120; bottom=96; used=set()
def asset(k):
 used.add(k);return Image.open(P/rows[k]['source']).convert('RGBA')
def crop(k):
 a=asset(k);return a.crop(a.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox())
def render(e):
 r=ET.Element(ns+'svg',{'viewBox':vb,'width':str(W),'height':str(H)});r.extend(e);return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=ET.tostring(r),output_width=W,output_height=H))).convert('RGBA')
def pd(g):
 if g.geom_type=='Polygon':return ' '.join('M '+' L '.join(f'{x:.12g},{y:.12g}' for x,y in a.coords)+' Z' for a in [g.exterior,*g.interiors])
 return ' '.join(pd(p) for p in g.geoms)
union={t:unary_union(p) for t,p in territories.items()}; masks={}
for t in union:
 elems=[ET.Element(ns+'path',{'d':pd(union[t]),'fill':'white','fill-rule':'evenodd'})]
 for p in paths:
  if p.get('data-territory')==t:
   q=copy.deepcopy(p);q.set('fill','white');elems.append(q)
 masks[t]=render(elems).getchannel('A')
land=Image.new('L',(W,H));
for m in masks.values():land=ImageChops.lighter(land,m)
a=asset('B01-O02').convert('RGB').resize((W//2,H//2),Image.Resampling.LANCZOS);ocean=Image.new('RGB',(W,H))
for j in range(2):
 for i in range(2):
  z=ImageOps.mirror(a) if i else a
  if j:z=ImageOps.flip(z)
  ocean.paste(z,(i*W//2,j*H//2))
ocean=Image.blend(ImageEnhance.Contrast(ocean).enhance(.55),Image.new('RGB',(W,H),'#28505b'),.42);im=ocean.convert('RGBA');paper=ImageOps.fit(asset('B01-P02').convert('RGB'),(W,H));paper=ImageEnhance.Contrast(paper).enhance(1.30)
colors={'WA':'#a9af78','OR':'#c6b67a','NV':'#d5a071','CA':'#d8bc80'}
for t,m in masks.items():
 tex=ImageOps.colorize(ImageOps.grayscale(paper),'#624329','#ffe0a2',mid=colors[t],midpoint=165);im.paste(Image.blend(tex,Image.new('RGB',(W,H),colors[t]),.04),(0,0),m)
def xy(x,y):return round((x+45)*S),round((y-35)*S)
def stamp(k,x,y,w,t=None,anchor=False,opacity=1):
 a=crop(k);a=a.resize((round(w*S),round(a.height*w*S/a.width)),Image.Resampling.LANCZOS);al=a.getchannel('A');rgb=a.convert('RGB')
 if t:rgb=Image.blend(ImageEnhance.Color(rgb).enhance(.94),Image.new('RGB',a.size,colors[t]),.10)
 a=rgb.convert('RGBA');a.putalpha(al.point(lambda v:round(v*opacity)));px,py=xy(x,y);pos=(px-a.width//2,py-(a.height if anchor else a.height//2));layer=Image.new('RGBA',(W,H));layer.alpha_composite(a,pos)
 if t:
  # A soft contact shadow and feathered base ground the drawing without changing its outline.
  raw=layer.getchannel('A'); shade=Image.new('L',(W,H)); shade.paste(raw,(0,4));shade=shade.filter(ImageFilter.GaussianBlur(5));shade=ImageChops.multiply(shade,masks[t]).point(lambda v:round(v*.23));shadow=Image.new('RGBA',(W,H),'#59432b');shadow.putalpha(shade);im.alpha_composite(shadow)
  layer.putalpha(ImageChops.multiply(raw,masks[t]))
 elif not anchor:layer.putalpha(ImageChops.multiply(layer.getchannel('A'),ImageChops.invert(land)))
 im.alpha_composite(layer);return pos,a.size
# Proposed decorative clusters, with a containment check against each original territory mask.
proposals=[('B03-F04',175,119,45,'WA'),('B03-F03',192,144,31,'WA'),('B02-M04',234,112,83,'WA'),('B03-F02',184,169,17,'OR'),('B03-F05',187,183,57,'OR'),('B03-F04',170,205,36,'OR'),('B02-M03',234,245,65,'OR'),('B03-F04',161,238,32,'OR'),('B02-M06',292,345,72,'NV'),('B02-M07',273,390,40,'NV'),('B02-M02',270,329,46,'NV'),('B02-M04',215,369,57,'CA'),('B02-M02',221,395,46,'CA'),('B03-F03',157,271,39,'CA'),('B03-F04',177,287,30,'CA'),('B02-M03',224,430,54,'CA'),('B02-M06',265,478,42,'CA'),('B03-F01',226,488,18,'CA')]
# Avoid clipping art at shorelines; choose nearby decorative positions only, never city coordinates.
placements=[]; placement_checks=[]
import numpy as np
maskarrays={t:np.asarray(m) for t,m in masks.items()}
for k,x,y,w,t in proposals:
 a=crop(k); best=None
 for f in [1,.85,.7,.55]:
  ww=round(w*f*S);hh=round(a.height*ww/a.width);aa=np.asarray(a.getchannel('A').resize((ww,hh),Image.Resampling.LANCZOS),dtype=np.float32);total=aa.sum()
  for dx,dy in [(0,0),(-8,0),(8,0),(0,-8),(0,8),(-12,-12),(12,-12),(-12,12),(12,12),(-20,0),(20,0),(0,-20),(0,20)]:
   px,py=xy(x+dx,y+dy);l=px-ww//2;u=py-hh//2
   if l<0 or u<0 or l+ww>W or u+hh>H:continue
   coverage=float((aa*(maskarrays[t][u:u+hh,l:l+ww]/255)).sum()/total)
   if coverage>=.985:
    best=(k,x+dx,y+dy,ww/S,t,coverage);break
  if best:break
 if best:
  k,x,y,w,t,c=best;placements.append((k,x,y,w,t));placement_checks.append({'asset':k,'coverage':c});stamp(k,x,y,w,t,opacity=.96)
im.alpha_composite(render([ET.Element(ns+'path',{'d':pd(q),'fill':'none','stroke':'#33291f','stroke-width':'2.0','stroke-linejoin':'round'}) for q in union.values()]))
for k,x,y,w in [('B05-O01',24,154,69),('B05-O02',70,565,87),('B05-O03',367,620,74)]:stamp(k,x,y,w)
d=ImageDraw.Draw(im);fp='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'; font=ImageFont.truetype(fp,29);state=ImageFont.truetype(fp,27);small=ImageFont.truetype(fp,22)
for t,n,x,y in [('WA','WASHINGTON',244,137),('OR','OREGON',233,212),('NV','NEVADA',274,308),('CA','CALIFORNIE',215,417)]:d.text(xy(x,y),n,font=state,anchor='mm',fill='#33291f',stroke_width=3,stroke_fill='#e2c99b')
# Label positions are presentation-only. Marker base and anchor dot share exact source coordinates.
labels={'Mendocino':(95,286,'rm'),'Fort Point':(111,337,'rm'),'San Francisco':(117,374,'rm'),'Sacramento':(179,329,'lm'),'Los Angeles':(195,472,'lm'),'Avalon':(197,524,'lm')};sizes={'M':30,'V':23,'P':19,'L':20};mk={'M':'B04-M01','V':'B04-V01','P':'B04-P01','L':'B04-L01'};anchors=[]
for r in dest:
 x,y=float(r['x']),float(r['y']);p=xy(x,y);lx,ly,align=labels[r['nom_americain']];q=xy(lx,ly);d.line([p,q],fill='#ead7ac',width=6);d.line([p,q],fill='#4c3928',width=2)
for r in sorted(dest,key=lambda r:float(r['y'])):
 x,y=float(r['x']),float(r['y']);pos,sz=stamp(mk[r['categorie']],x,y,sizes[r['categorie']],anchor=True);p=xy(x,y);d=ImageDraw.Draw(im);d.ellipse((p[0]-4,p[1]-4,p[0]+4,p[1]+4),fill='#8b382c',outline='#fff2d6',width=1);lx,ly,align=labels[r['nom_americain']];d.text(xy(lx,ly),r['nom_americain'],font=font,anchor=align,fill='#38291d',stroke_width=4,stroke_fill='#f2dfb6');anchors.append({'id':r['id'],'x':x,'y':y,'screen_anchor':p,'image_box':[pos,sz]})
canvas=ImageOps.fit(asset('B01-P02').convert('RGB'),(W,H+top+bottom)).convert('RGBA');canvas.alpha_composite(im,(0,top));d=ImageDraw.Draw(canvas);d.rectangle((2,top,W-3,H+top-1),outline='#30251d',width=5);d.text((40,60),'BB WORLD LAB — PACIFIQUE',font=ImageFont.truetype(fp,47),anchor='lm',fill='#39271c');d.text((W-35,60),'R01',font=font,anchor='rm',fill='#39271c');d.text((35,H+top+bottom//2),'B07-V3 • 4 États • 6 destinations • Reliefs indicatifs',font=small,anchor='lm',fill='#39271c')
assert sh(src)==before and sh(destsrc)==db
canvas.convert('RGB').save(P/'WL03-B07-V3-pacifique.png');canvas.resize((1020,round(canvas.height*1020/W)),Image.Resampling.LANCZOS).convert('RGB').save(P/'WL03-B07-V3-apercu.png')
report={'source_commit':'4fdc0dea347963b810c256acf9357074cbc74398','source_blob':'bfbb99474943bd144cf90d0a69814dfd9a62683f','regional_fingerprint':h,'expected':2898810283,'surfaces':len(paths),'vertices':verts,'territories':list(territories),'svg_sha256_unchanged':before,'csv_sha256_unchanged':db,'destinations':anchors,'assets_checked':len(rows),'assets_used':sorted(used),'decorative_placements':placements,'placement_checks':placement_checks,'dimensions':canvas.size,'certification':'exploratory; not BB-GFX V2 certified','method':'Pillow composition; CairoSVG masks from original coordinates; no generative imagery'};(P/'WL03-B07-V3-controle.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));print(len(paths),verts,len(dest),canvas.size, len(used))
