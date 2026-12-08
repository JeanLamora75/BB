"""W05 : polygonisation vectorielle, sans modification du calque visible.
Usage : python polygoniser.py dossier_W04.4 dossier_sortie
"""
import collections, colorsys, csv, hashlib, json, re, sys
from pathlib import Path
import xml.etree.ElementTree as ET
import shapely as sh
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union, polygonize_full, nearest_points
import cairosvg
from PIL import Image, ImageDraw, ImageFont
src,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
svg=src/'W04.4-geometrie.svg'; cat=src/'catalogue-territorial-candidat.json'
s=svg.read_text(); catalog=json.loads(cat.read_text()); rec=catalog['surfaces']; byid={r['surface']:r for r in rec}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
write=lambda p,d:p.write_text(json.dumps(d,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
coords=lambda d:[(float(x),float(y)) for x,y in re.findall(r'([\d.]+),([\d.]+)',d)]
assert len(byid)==222 and len({r['territoire'] for r in rec})==54 and all(r['territoire']!='DC' for r in rec)
assert len(catalog['entites'])==51 and not catalog['dc']['surfaces']
# The even-odd source fill is reconstructed without approximation or grid rounding.
rings=[Polygon(coords(r)) for r in re.search(r'id="land-mask"[^>]* d="([^"]+)"',s)[1].split('M ')[1:]]
assert all(p.is_valid for p in rings)
land=Polygon()
for p in rings:land=land.symmetric_difference(p)
assert land.is_valid
paths={k:LineString(coords(v)) for k,v in re.findall(r'id="((?:F\d+)|(?:A\w+-C\d+))" d="([^"]+)"',s)}; assert len(paths)==92
# Endpoint repair only in the derived topology, not in the visible 92 paths.
ls=list(paths.values());adds=[]; repairs=[]
for i,(k,l) in enumerate(paths.items()):
 other=unary_union([land.boundary,*ls[:i],*ls[i+1:]])
 for end,c in [('debut',l.coords[0]),('fin',l.coords[-1])]:
  p=Point(c);d=p.distance(other)
  if 0<d<=.01:
   q=nearest_points(p,other)[1];seg=LineString([p,q]);adds.append(seg);repairs.append({'frontiere':k,'extremite':end,'de':list(c),'vers':list(q.coords[0]),'longueur_px':seg.length})
polys,cuts,dangles,invalid=polygonize_full(unary_union([land.boundary,*ls,*adds]));assert not len(invalid.geoms)
faces=[p for p in polys.geoms if land.covers(p.representative_point())];tree=sh.STRtree(faces);matches={}
for r in rec:
 ix=tree.query(Point(float(r['ancre_x']),float(r['ancre_y'])),predicate='within');assert len(ix)==1 and int(ix[0]) not in matches
 matches[int(ix[0])]=r['surface']
# Faces absent from the historical raster inventory: allocate exclusively by maximal shared edge.
# Retain the individual face and its coordinates in the audit. No area disappears.
groups=collections.defaultdict(list);fragments=[]
for i,k in matches.items():groups[k].append(faces[i])
for i,p in enumerate(faces):
 if i in matches:continue
 candidates=sorted([(p.boundary.intersection(faces[j].boundary).length,matches[j]) for j in tree.query(p,predicate='intersects') if j in matches],reverse=True)
 assert candidates and candidates[0][0]>0
 edge,k=candidates[0];groups[k].append(p);fragments.append({'surface_receptrice':k,'territoire':byid[k]['territoire'],'aire_px2':p.area,'bord_partage_px':edge,'alternatives':[[c,d] for d,c in candidates if d>0],'wkt':p.wkt})
g={k:sh.normalize(unary_union(groups[k])) for k in sorted(groups)}
assert len(g)==222 and all(p.geom_type=='Polygon' and p.is_valid and not p.is_empty for p in g.values())
assert sh.coverage_is_valid(list(g.values()))
# Round-trip exact binary-double coordinates through SVG path strings, no simplifying or rounding.
def path(p):
 def ring(r):
  xy=list(r.coords)[:-1]; return 'M '+' L '.join(f'{x!r},{y!r}' for x,y in xy)+' Z'
 return ' '.join(ring(r) for r in [p.exterior,*p.interiors])
# repr(float) may use e notation for tiny coordinates; here all coordinates are positive and in map range.
def readpath(d):
 rr=[coords(r) for r in d.split('M ')[1:]]; return Polygon(rr[0],rr[1:])
territories=collections.defaultdict(list)
for k in g:territories[byid[k]['territoire']].append(k)
colors={c:'#%02x%02x%02x'%tuple(int(x*255) for x in colorsys.hsv_to_rgb((i*.61803398875)%1,.43,.88)) for i,c in enumerate(sorted(territories))}
def layer(control=False):
 a=['<g id="territorial-surfaces" fill-rule="evenodd" stroke="none"'+(' pointer-events="none"' if control else ' fill="transparent" pointer-events="fill"')+'>']
 for c,ks in sorted(territories.items()):
  a.append(f'<g id="territory-{c}" data-territory="{c}"'+(f' fill="{colors[c]}"' if control else '')+'>')
  for k in ks:a.append(f'<path id="surface-{k}" data-surface="{k}" data-territory="{c}" d="{path(g[k])}"/>')
  a.append('</g>')
 a.append('</g>');return '\n'.join(a)
# Preserve original source text, including all coast and border groups, exactly.
master=s.replace('</svg>','\n'+layer()+'\n</svg>');(out/'W05-maitre.svg').write_text(master)
assert master.replace('\n'+layer()+'\n','')==s
control=s.replace('<g id="internal-borders"',layer(True)+'\n<g id="internal-borders"',1)
(out/'W05-controle.svg').write_text(control)
cairosvg.svg2png(bytestring=control.encode(),write_to=str(out/'W05-controle.png'),background_color='white')
# Parse the actual delivered master, and verify its geometries independently of the constructed objects.
root=ET.fromstring(master);ns={'s':'http://www.w3.org/2000/svg'}
svg_paths=[x for x in root.findall('.//s:path',ns) if x.attrib.get('id','').startswith('surface-')]
assert len(svg_paths)==222 and len({x.attrib['id'] for x in root.iter() if 'id' in x.attrib})==len([x for x in root.iter() if 'id' in x.attrib])
roundtrip={x.attrib['data-surface']:readpath(x.attrib['d']) for x in svg_paths};assert all(x.attrib['data-territory']==byid[x.attrib['data-surface']]['territoire'] for x in svg_paths)
assert set(roundtrip)==set(g) and all(p.is_valid and p.equals(g[k]) for k,p in roundtrip.items());assert sh.coverage_is_valid(list(roundtrip.values()))
u=unary_union(list(roundtrip.values()));diff=u.symmetric_difference(land).area;overlap=0.;pairs=0
tr=sh.STRtree(list(roundtrip.values()));geos=list(roundtrip.values())
for i,p in enumerate(geos):
 for j in tr.query(p,predicate='intersects'):
  if j>i:
   ar=p.intersection(geos[j]).area;overlap+=ar;pairs+=int(ar>1e-8)
assert diff<1e-8 and overlap<1e-8 and pairs==0
# Exact source-derived measures differ from the raster areas because the old strokes excluded pixels.
rows=[]
for k,p in roundtrip.items():
 r=byid[k];rows.append({'surface':k,'territoire':r['territoire'],'aire_raster_W04_4_px2':float(r['aire_px2']),'aire_vectorielle_px2':p.area,'statut_attribution':'VALIDE_W04_4','statut_historique':r['statut'],'svg_id':'surface-'+k,'trous':len(p.interiors),'ancre_x':float(r['ancre_x']),'ancre_y':float(r['ancre_y'])})
rows.sort(key=lambda r:r['surface'])
with (out/'surfaces-222.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]),delimiter=';');w.writeheader();w.writerows(rows)
ref={r['code']:r for r in catalog['entites']};ref.update({r['code']:r for r in catalog['autonomies_candidates']})
assert len(ref)==55
ents=[]
for c,r in sorted(ref.items()):
 ks=territories.get(c,[]);ents.append({'id':c,'nom':r.get('etat',r.get('nom')),'fips':r.get('fips'),'type':'district_federal' if c=='DC' else 'autonomie' if c.startswith('IND') else 'etat_inspire','surfaces':ks,'svg_group':None if c=='DC' else 'territory-'+c,'aire_vectorielle_px2':sum(g[k].area for k in ks),'statut_attribution':'VALIDE_W04_4','interaction_carte':bool(ks)})
assert sum(len(e['surfaces']) for e in ents)==222 and len([e for e in ents if e['surfaces']])==54
write(out/'catalogue-55-entites.json',{'statut':'CANDIDAT_W05','validation_source':'W04.4 validé par le porteur','entites':ents,'surfaces':rows})
# Preserve visual annotations that are non-separating: four cut edges, two dangling edges.
write(out/'journal-topologie.json',{'raccords_numeriques':repairs,'faces_sans_ancre_rattachees':fragments,'traits_non_separateurs':{'cuts':[x.wkt for x in cuts.geoms],'dangles':[x.wkt for x in dangles.geoms]}})
micros={k:{'territoire':byid[k]['territoire'],'aire_raster_px2':float(byid[k]['aire_px2']),'aire_vectorielle_px2':g[k].area,'validite':g[k].is_valid,'bounds':g[k].bounds} for k in ('S148','S182','S218')}
write(out/'audit.json',{'statut':'CANDIDAT_TECHNIQUE_W05_VALIDATION_HUMAINE_REQUISE','source_sha256':{svg.name:sha(svg),cat.name:sha(cat)},'calque_visible_source_preserve':True,'frontieres_source':len(paths),'raccords_topologiques':len(adds),'raccord_longueur_totale_px':sum(x.length for x in adds),'raccord_max_px':max(x.length for x in adds),'faces_brutes':len(faces),'faces_sans_ancre_rattachees':len(fragments),'aire_faces_sans_ancre_px2':sum(x['aire_px2'] for x in fragments),'surface_ids':len(g),'polygones_valides':len(g),'entites':len(ents),'entites_avec_geometrie':len(territories),'DC_sans_geometrie':True,'aire_reference_vectorielle_px2':land.area,'aire_union_px2':u.area,'aire_raster_historique_px2':sum(float(r['aire_px2']) for r in rec),'difference_symetrique_px2':diff,'aire_chevauchement_px2':overlap,'paires_chevauchantes':pairs,'tolerance_aire_px2':1e-8,'coverage_is_valid':True,'lecture_svg_recontrolee':True,'traits_non_separateurs':{'cuts':len(cuts.geoms),'dangles':len(dangles.geoms)},'micro_surfaces':micros,'versions':{'shapely':sh.__version__,'GEOS':sh.geos_version_string,'cairosvg':cairosvg.__version__},'limites':'Les 39 micro-faces sont rattachées selon le bord commun maximal, décision topologique candidate. Les traits non séparateurs sont conservés visuellement. Aucun test navigateur ou moteur runtime.'})
# Zooms from the actual control SVG (same viewBox coordinates), no geometry changes.
im=Image.open(out/'W05-controle.png').convert('RGB');board=Image.new('RGB',(960,420),'white');dr=ImageDraw.Draw(board);font=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
for i,(k,m) in enumerate(micros.items()):
 x,y=g[k].representative_point().coords[0];x0=int(x)-24;y0=int(y)-24;crop=im.crop((x0,y0,x0+48,y0+48)).resize((288,288),Image.Resampling.NEAREST);board.paste(crop,(16+i*320,55));cx=16+i*320+(x-x0)*6;cy=55+(y-y0)*6;dr.ellipse((cx-9,cy-9,cx+9,cy+9),outline='#a41932',width=3);dr.text((16+i*320,14),f'{k} / {m["territoire"]}',font=font(22),fill='#20252a');dr.text((16+i*320,358),f'Vecteur : {m["aire_vectorielle_px2"]:.2f} px²',font=font(19),fill='#20252a');dr.text((16+i*320,386),f'Raster : {m["aire_raster_px2"]:.2f} px²',font=font(16),fill='#50565c')
board.save(out/'W05-micro-surfaces.png')
print(json.dumps(json.loads((out/'audit.json').read_text()),ensure_ascii=False,indent=2))
