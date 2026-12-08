"""Vérification indépendante des SVG W06 sérialisés et des CSV de correspondance."""
import csv, json, hashlib, re, sys, itertools, xml.etree.ElementTree as ET
from pathlib import Path
from shapely.geometry import Polygon, Point, box, LineString
from PIL import Image
src,out=map(Path,sys.argv[1:]); ns={'s':'http://www.w3.org/2000/svg'}
master=ET.parse(src/'W05-maitre.svg').getroot(); control=(src/'W05-controle.svg').read_text();cat=json.loads((src/'catalogue-55-entites.json').read_text());
paths={p.attrib['data-surface']:p.attrib['d'] for p in master.findall('.//s:path',ns) if 'data-surface' in p.attrib}
geo={k:Polygon(*[r[0],r[1:]]) for k,d in paths.items() for r in [[[(float(x),float(y)) for x,y in re.findall(r'([-+\d.eE]+),([-+\d.eE]+)',ring)] for ring in d.split('M ')[1:]]]} 
expected={r['surface']:r['territoire'] for r in cat['surfaces']}; results={}
for mode,count,tab in [('territoires',54,'correspondance-54-territoires.csv'),('surfaces',222,'correspondance-222-surfaces.csv')]:
 text=(out/f'W06-{mode}.svg').read_text(); marker=f'\n<g id="W06-numeros-{mode}"'; assert text[:text.index(marker)]+'</svg>'==control
 root=ET.fromstring(text); layer=root.find(f's:g[@id="W06-numeros-{mode}"]',ns); g=list(layer); guides=g[0].findall('s:path',ns); dots=g[1].findall('s:circle',ns); labels=g[2:];
 with (out/tab).open(encoding='utf-8-sig',newline='') as f: rows=list(csv.DictReader(f,delimiter=';'))
 assert len(labels)==len(rows)==count
 assert [r['numero'] for r in rows]==[f'{i:0{2 if mode=="territoires" else 3}d}' for i in range(1,count+1)]
 if mode=='surfaces':assert set(r['surface'] for r in rows)==set(paths) and all(expected[r['surface']]==r['territoire'] for r in rows)
 else:assert set(r['territoire'] for r in rows)==set(e['id'] for e in cat['entites'] if e['surfaces'])
 rects={}; lines={}; ext=0
 for lab,row in zip(labels,rows):
  k=row['surface_ancrage'] if mode=='territoires' else row['surface']; n=row['numero']; assert lab.attrib['data-surface']==k and lab.find('s:text',ns).text==n and expected[k]==row['territoire']
  rr=lab.find('s:rect',ns);x,y,w,h=[float(rr.attrib[z]) for z in ('x','y','width','height')]; rects[n]=box(x,y,x+w,y+h)
  assert 0<=x<x+w<=1448 and 0<=y<y+h<=1086
  anchor=Point(float(row['ancre_x']),float(row['ancre_y'])); assert geo[k].covers(anchor)
  if row['placement']=='externe':
   coords=[tuple(map(float,p)) for p in re.findall(r'([-+\d.eE]+),([-+\d.eE]+)',guides[ext].attrib['d'])]; assert tuple(anchor.coords[0])==coords[0]; assert (float(dots[ext].attrib['cx']),float(dots[ext].attrib['cy']))==coords[0]; lines[n]=LineString(coords);ext+=1
  else:assert geo[k].covers(rects[n])
 assert ext==len(guides)==len(dots)
 overlap=sum(a.intersects(b) for a,b in itertools.combinations(rects.values(),2));cross=sum(a.crosses(b) for a,b in itertools.combinations(lines.values(),2));traverse=sum(line.intersects(r) for n,line in lines.items() for m,r in rects.items() if m!=n);assert overlap==cross==traverse==0
 with Image.open(out/f'W06-{mode}.png') as im:assert im.size==(4344,3258)
 results[mode]={'numeros':count,'externes':ext,'chevauchements':overlap,'croisements':cross,'traverses':traverse,'ancres_valides':True,'svg_source_identique_hors_calque_numeros':True,'png_dimensions':[4344,3258]}
print(json.dumps(results,indent=2,ensure_ascii=False));(out/'verification-export.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
