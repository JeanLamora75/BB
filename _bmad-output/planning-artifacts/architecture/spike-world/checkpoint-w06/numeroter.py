"""W06 : cartes de contrôle numérotées. Aucun changement de géométrie W05.
Usage : python numeroter.py /chemin/vers/checkpoint-w05 /chemin/vers/sortie
"""
import csv, hashlib, json, math, re, sys, itertools, xml.etree.ElementTree as ET
from pathlib import Path
from shapely.geometry import Polygon, Point, box, LineString
from shapely.ops import polylabel, unary_union
import shapely, cairosvg
SRC, OUT = map(Path, sys.argv[1:]); OUT.mkdir(parents=True, exist_ok=True)
COMMIT='f656b5b3b8b1220fa26a265401fad28d0f9bc78d'
EXPECTED={'W05-maitre.svg':'bfbb99474943bd144cf90d0a69814dfd9a62683f','W05-controle.svg':'47c857a83891b00fd4f01289916c867de965cc64','catalogue-55-entites.json':'302f5573a95c01e447c11de967f91fbf8f31c35c','surfaces-222.csv':'9e154bd073fb2d8aa5d178611ff360ddeb6045d2'}
def gitsha(b): return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
for p,h in EXPECTED.items(): assert gitsha((SRC/p).read_bytes())==h,p
master=(SRC/'W05-maitre.svg').read_text(); control=(SRC/'W05-controle.svg').read_text(); cat=json.loads((SRC/'catalogue-55-entites.json').read_text())
ns={'s':'http://www.w3.org/2000/svg'}
root=ET.fromstring(master); cr=ET.fromstring(control)
W,H=1448,1086
paths={p.attrib['data-surface']:p for p in root.findall('.//s:path',ns) if 'data-surface' in p.attrib}
cpaths={p.attrib['data-surface']:p for p in cr.findall('.//s:path',ns) if 'data-surface' in p.attrib}
assert len(paths)==len(cpaths)==222 and all(paths[k].attrib['d']==cpaths[k].attrib['d'] for k in paths)
num=r'[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?'
def parse(d):
 rings=[[(float(x),float(y)) for x,y in re.findall(f'({num}),({num})',s)] for s in d.split('M ')[1:]]
 return Polygon(rings[0],rings[1:])
geo={k:parse(p.attrib['d']) for k,p in paths.items()}
assert all(g.is_valid and not g.is_empty for g in geo.values()) and shapely.coverage_is_valid(list(geo.values()))
land=unary_union(list(geo.values())); landtree=shapely.STRtree(list(geo.values())); landpolys=list(geo.values())
byid={s['surface']:s for s in cat['surfaces']}; assert set(byid)==set(geo)
ents={e['id']:e for e in cat['entites']}; assert len(ents)==55 and not ents['DC']['surfaces']
assert sorted(k for e in ents.values() for k in e['surfaces'])==sorted(geo)
assert all(byid[k]['territoire']==paths[k].attrib['data-territory']==e['id'] for e in ents.values() for k in e['surfaces'])
assert all(abs(geo[k].area-r['aire_vectorielle_px2'])<1e-8 for k,r in byid.items())
with (SRC/'surfaces-222.csv').open(encoding='utf-8-sig',newline='') as f: inv={r['surface']:r for r in csv.DictReader(f,delimiter=';')}
assert set(inv)==set(geo) and all(inv[k]['territoire']==byid[k]['territoire'] for k in geo)
# Preserve all historic identifiers. The control serial number is an independent attribute.
terrrows=[]; surfrows=[]
for i,c in enumerate(sorted(set(ents)-{'DC'}),1):
 e=ents[c]; main=max(e['surfaces'],key=lambda k:(geo[k].area,k)); terrrows.append({'numero':f'{i:02d}','territoire':c,'nom':e['nom'] or '', 'type':e['type'],'surface_ancrage':main,'nombre_surfaces':len(e['surfaces']),'surfaces':','.join(e['surfaces']),'svg_group':e['svg_group']})
terrnums={r['territoire']:r['numero'] for r in terrrows}
for i,k in enumerate(sorted(geo),1):
 c=byid[k]['territoire']; surfrows.append({'numero':f'{i:03d}','surface':k,'territoire':c,'numero_territoire':terrnums[c],'aire_vectorielle_px2':f'{geo[k].area:.9f}','svg_id':paths[k].attrib['id']})
# Labels: internal if the whole box fits; otherwise find a free position with a leader.
# Largest first for internal labels; external placements ordered by smallest candidate pool.
def solve(rows,mode):
 fw,fh,fs=(27,21,14) if mode=='territoires' else (24,14,10)
 hw,hh=fw/2,fh/2; margin=2.0
 def rect(x,y):return box(x-hw,y-hh,x+hw,y+hh)
 def reserved(r): return r.buffer(margin,join_style=2)
 def free(r,placed):
  a,b,c,d=r.bounds
  return all(c<o['bounds'][0]-margin or a>o['bounds'][2]+margin or d<o['bounds'][1]-margin or b>o['bounds'][3]+margin for o in placed)
 def anchors(g):
  p=polylabel(g,tolerance=.25); return (p.x,p.y)
 pending=[]; placed=[]
 for r in rows:
  k=r['surface_ancrage'] if mode=='territoires' else r['surface']; g=geo[k]; ax,ay=anchors(g)
  obj={'row':r,'surface':k,'g':g,'anchor':(ax,ay)};pending.append(obj)
 for o in sorted(pending,key=lambda o:(-o['g'].area,o['row']['numero'])):
  x,y=o['anchor']; r=rect(x,y)
  if o['g'].covers(r) and free(r,placed): o.update(pos=(x,y),rect=r,reserve=reserved(r),bounds=r.bounds,leader=None);placed.append(o)
 external=[o for o in pending if 'pos' not in o]
 def intersects_any(line,r,placed):
  a,b,c,d=line.bounds; e,f,g,h=r.bounds
  for p in placed:
   i,j,k,l=p['bounds']
   if not (c<i or a>k or d<j or b>l) and line.intersects(p['rect']):return True
   if p['leader'] is not None:
    i,j,k,l=p['lbounds']
    if not (g<i or e>k or h<j or f>l) and r.intersects(p['leader']):return True
  return False
 def score_candidates(o):
  ax,ay=o['anchor']; candidates=[]
  for rad in range(13,202,7):
   for j in range(16):
    a=math.tau*j/16; x,y=ax+rad*math.cos(a),ay+rad*math.sin(a);r=rect(x,y)
    if not (3<x-hw and x+hw<W-3 and 3<y-hh and y+hh<H-3):continue
    if not free(r,placed):continue
    # penalize covering any other land, favor sea or whitespace; no geometry changed.
    ar=sum(r.intersection(landpolys[int(i)]).area for i in landtree.query(r,predicate='intersects'))
    end=(min(max(ax,x-hw),x+hw),min(max(ay,y-hh),y+hh));line=LineString([(ax,ay),end]);
    if line.length<1:continue
    # Avoid crossing labels already fixed inside large surfaces.
    # intersection with labels tested only for shortlisted candidates
    score=rad+ar*.48
    candidates.append((score,rad,j,x,y,r,line,ar))
  candidates.sort(key=lambda t:(t[0],t[1],t[2]));return candidates[:180]
 # Candidate pools calculated once with internal labels only.
 pools={o['row']['numero']:score_candidates(o) for o in external}
 for o in sorted(external,key=lambda o:(len(pools[o['row']['numero']]),o['g'].area,o['row']['numero'])):
  cand=pools[o['row']['numero']]; options=[]
  for c in cand:
   score,rad,j,x,y,r,line,ar=c
   if not free(r,placed):continue
   if intersects_any(line,r,placed):continue
   a,b,c1,d=line.bounds
   crossings=sum(line.crosses(p['leader']) for p in placed if p['leader'] is not None and not (c1<p['lbounds'][0] or a>p['lbounds'][2] or d<p['lbounds'][1] or b>p['lbounds'][3]))
   options.append((score+crossings*100,crossings,c))
  if not options:
   # Full-page fallback: no overlapping boxes; crossing lines allowed and audited.
   for c in cand:
    score,rad,j,x,y,r,line,ar=c
    if free(r,placed):options.append((score+1000,0,c))
  if not options: raise RuntimeError('No label location '+o['row']['numero'])
  _,_,(_,_,_,x,y,r,line,ar)=min(options,key=lambda a:(a[0],a[1],a[2][1],a[2][2]));o.update(pos=(x,y),rect=r,reserve=reserved(r),bounds=r.bounds,leader=line,lbounds=line.bounds);placed.append(o)
 assert len(placed)==len(rows)
 assert all(not a['rect'].intersects(b['rect']) for a,b in itertools.combinations(placed,2))
 assert all(o['g'].covers(Point(o['anchor'])) for o in placed)
 return sorted(placed,key=lambda o:o['row']['numero']), (fw,fh,fs)
def f(x):return f'{x:.3f}'
def layer(placed,dims,mode):
 fw,fh,fs=dims; lines=[f'<g id="W06-numeros-{mode}" pointer-events="none">','<g fill="none" stroke="#233747" stroke-width="0.85" stroke-linecap="round">']
 for o in placed:
  if o['leader'] is not None:
   a,b=o['leader'].coords;lines.append(f'<path d="M {f(a[0])},{f(a[1])} L {f(b[0])},{f(b[1])}"/>')
 lines.append('</g>');lines.append('<g fill="#233747" stroke="#fff" stroke-width="0.55">')
 for o in placed:
  if o['leader'] is not None: x,y=o['anchor'];lines.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="1.7"/>')
 lines.append('</g>')
 for o in placed:
  n=o['row']['numero'];x,y=o['pos'];outer=o['leader'] is not None
  lines.append(f'<g id="numero-{mode}-{n}" data-surface="{o["surface"]}"><rect x="{f(x-fw/2)}" y="{f(y-fh/2)}" width="{fw}" height="{fh}" rx="{3 if mode=="surfaces" else 5}" fill="#ffffff" fill-opacity="{1 if outer else .90}" stroke="#34495a" stroke-width="{.85 if outer else .55}"/><text x="{f(x)}" y="{f(y+fs*.35)}" font-family="DejaVu Sans,sans-serif" font-size="{fs}" font-weight="bold" text-anchor="middle" fill="#182a38">{n}</text></g>')
 lines.append('</g>');return '\n'.join(lines)
def export(rows,mode):
 placed,dims=solve(rows,mode); l=layer(placed,dims,mode); svg=control.replace('</svg>','\n'+l+'\n</svg>');assert svg.replace('\n'+l+'\n','')==control
 path=OUT/f'W06-{mode}.svg';path.write_text(svg);cairosvg.svg2png(bytestring=svg.encode(),write_to=str(OUT/f'W06-{mode}.png'),output_width=W*3,output_height=H*3,background_color='white')
 for o in placed:
  o['row'].update({'ancre_x':f(o['anchor'][0]),'ancre_y':f(o['anchor'][1]),'numero_x':f(o['pos'][0]),'numero_y':f(o['pos'][1]),'placement':'externe' if o['leader'] is not None else 'interne'})
 leaders=[o for o in placed if o['leader'] is not None]; crosses=sum(a['leader'].crosses(b['leader']) for a,b in itertools.combinations(leaders,2));through=sum(a['leader'].intersects(b['rect']) for a in leaders for b in placed if a is not b)
 print(mode,len(placed),len(leaders),crosses,through,flush=True)
 return {'numeros':len(placed),'internes':len(placed)-len(leaders),'externes':len(leaders),'chevauchements_etiquettes':0,'croisements_guides':crosses,'guides_traversant_autre_etiquette':through,'ancres_dans_surface':True,'geometrie_source_inchangee':True}
report={'territoires':export(terrrows,'territoires'),'surfaces':export(surfrows,'surfaces')}
def writecsv(name,rows):
 with (OUT/name).open('w',encoding='utf-8-sig',newline='') as f: w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter=';');w.writeheader();w.writerows(rows)
writecsv('correspondance-54-territoires.csv',terrrows);writecsv('correspondance-222-surfaces.csv',surfrows)
report.update({'source_commit':COMMIT,'source_git_blobs':EXPECTED,'DC':{'numero_carte':None,'geometrie':None,'statut':'validé sans géométrie'},'surface_count':len(geo),'territoire_count':len(terrrows),'couverture_valide':True,'versions':{'shapely':shapely.__version__,'cairosvg':cairosvg.__version__},'statut':'CANDIDAT_W06_VALIDATION_HUMAINE'})
(OUT/'audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False,sort_keys=True)+'\n')
