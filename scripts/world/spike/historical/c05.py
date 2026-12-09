from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,csv,struct,re,xml.etree.ElementTree as ET,zipfile,collections
from shapely.geometry import Polygon,Point
P=Path('/mnt/data'); O=P/'WL03-C05'; O.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
load=lambda p:json.loads(p.read_text())
root=P/'BB-WORLD-WL03-livraison'; cat=load(root/'scripts/world/catalogues/wl03.json'); svg=P/'WL03-1b-regions.svg'; dest=P/'WL02-destinations-50.csv'; sh=sha(svg); dh=sha(dest)
assert sh==cat['geometry']['sha256']; assert dh=='500e0c49ac57e458eb8678380d56551f3603ffc34230d9af3fcfeeab74a903cc'
for a in cat['resources']:
 for v in ('original','preferred'): assert sha(root/a[v]['path'])==a[v]['sha256']
world=load(P/'WL03-B06-V3-controle.json'); pac=load(P/'WL03-B07-V3-controle.json'); names=['Pacifique','Rocheuses','Sud-Ouest','Grandes Plaines','Golfe du Mexique','Grands Lacs','Centre-Est','Sud-Est','Atlantique central','Nord-Est','Alaska','Hawaï']; refs={'R01':(P/'WL03-B07-V3-pacifique.png',pac,'B07-V3')}
for lot in ['C01','C02-V2','C03-V2','C04-V2']:
 d=P/('WL03-'+lot); j=load(d/'controle.json');assert j['geometry_sha256']==sh and j['destinations_sha256']==dh
 for r in j['regions']:refs[r['region']]=(d/(r['region']+'.png'),r,lot)
ns='{http://www.w3.org/2000/svg}'; t=ET.parse(svg).getroot(); rows=list(csv.DictReader(dest.open())); byid={r['id']:r for r in rows}; byname={r['nom_americain']:r for r in rows}; surf=set(); terr=set(); ids=set(); records=[]
for i,name in enumerate(names,1):
 rid=f'R{i:02}'; path,r,lot=refs[rid]; h=2166136261; verts=0; shapes={}; ts=set()
 for p in t.find(ns+f'g[@id="region-{rid}"]').findall(ns+'path'):
  rings=[]; sid=p.get('id')[8:]; territory=p.get('data-territory'); assert sid not in surf; surf.add(sid); ts.add(territory)
  for ring in re.split(r'M\s*',p.get('d'))[1:]:
   pts=[tuple(map(float,a)) for a in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',ring)]; rings.append(pts);verts+=len(pts)
   for pt in pts:
    for n in pt:
     for b in struct.pack('>d',n):h=((h^b)*16777619)&0xffffffff
   h=((h^249)*16777619)&0xffffffff
  h=((h^250)*16777619)&0xffffffff; shapes[sid]=(territory,Polygon(rings[0],rings[1:]))
 assert h==world['region_hashes_github'][i-1]==r.get('fingerprint',r.get('regional_fingerprint'));assert verts==r['vertices'] and len(shapes)==r['surfaces'];assert ts==set(r['territories']);assert not terr&ts;terr|=ts
 expected={d['id'] for d in rows if d['territoire'] in ts}; actual=set()
 for d in r['destinations']:
  q=byid[d['id']] if 'id' in d else byname[d['name']]; assert float(q['x'])==float(d['x']) and float(q['y'])==float(d['y']); pt=Point(float(q['x']),float(q['y']));tt,poly=shapes[q['surface']];assert tt==q['territoire'] and poly.contains(pt) and sum(p.contains(pt) for _,p in shapes.values())==1;actual.add(q['id'])
 assert actual==expected and not ids&actual;ids|=actual
 with Image.open(path) as im: im.load(); assert list(im.size)==r['dimensions']; dims=im.size
 digest=sha(path);assert 'sha256' not in r or digest==r['sha256'];records.append(dict(region=rid,name=name,version=lot,surfaces=len(shapes),vertices=verts,territories=len(ts),destinations=len(actual),fingerprint=h,sha256=digest,dimensions=dims,prior_png_hash_verified='sha256' in r))
assert len(surf)==222 and len(terr)==54 and len(ids)==50 and sum(r['vertices'] for r in records)==8305
wp=P/'WL03-B06-V3-monde.png'; assert list(Image.open(wp).size)==world['dimensions'];
# Harmonisation éditoriale: same page framing, title and scale-to-fit, no raster modifications to originals.
font=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVu'+('Serif-Bold' if b else 'Sans')+'.ttf',n)
board=Image.new('RGB',(2400,3300),'#e9dcc0'); d=ImageDraw.Draw(board);d.text((70,45),'BB WORLD LAB — Atlas artistique',font=font(65,True),fill='#38291d');d.text((73,135),'C05  •  12 régions  •  222 surfaces  •  50 destinations',font=font(32),fill='#65543e');
for i,r in enumerate(records):
 x=55+(i%3)*780;y=210+(i//3)*755;d.rounded_rectangle((x,y,x+750,y+725),radius=12,fill='#f4e8ce',outline='#9d8969',width=2);d.text((x+20,y+18),r['region']+' — '+r['name'],font=font(32,True),fill='#38291d');im=Image.open(refs[r['region']][0]).convert('RGB');im.thumbnail((710,610),Image.Resampling.LANCZOS);board.paste(im,(x+(750-im.width)//2,y+65+(610-im.height)//2));d.text((x+20,y+685),f"{r['surfaces']} surfaces  •  {r['destinations']} destinations  •  {r['version']}",font=font(21),fill='#65543e')
board.save(O/'atlas-regions.jpg',quality=92); preview=board.copy();preview.thumbnail((1200,1650));preview.save(O/'atlas-apercu.jpg',quality=92)
report=dict(scope='C05 — consolidation et harmonisation éditoriale, sans recomposition',source_commit=cat['source_commit'],source_blob=cat['source_blob'],geometry_sha256=sh,destinations_sha256=dh,original_assets=32,corrected_assets=6,regions=records,world=dict(sha256=sha(wp),dimensions=world['dimensions'],prior_png_hash_verified=False,active_regions=world['active_regions']),limitations=['Empreintes PNG historiques absentes des rapports monde et Pacifique; empreintes actuelles enregistrées.','Pas de test interactif, ni certification BB-GFX V2.','Harmonisation de présentation uniquement; styles internes des cartes validées conservés.'])
(O/'controle.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));(O/'README.md').write_text('# Atlas BB World Lab — C05\n\nTreize cartes validées individuellement, réunies sans retouche des PNG. Atlas de consultation, pas de ressources runtime.\n\nContrôle local des 12 empreintes régionales contre les références GitHub enregistrées dans B06-V3, 222 surfaces, 8305 sommets, 54 territoires et 50 destinations. Les deux PNG pilotes ne possèdent pas de SHA historique dans leurs rapports respectifs.\n\nStatut : candidat à validation C05, non certifié BB-GFX V2.\n')
with zipfile.ZipFile(P/'BB-WORLD-WL03-C05-atlas.zip','w',zipfile.ZIP_DEFLATED) as z:
 z.write(wp,'cartes/R00-monde.png')
 for rid,(p,r,lot) in refs.items():z.write(p,'cartes/'+rid+'.png')
 for p in O.iterdir():z.write(p,p.name)
 z.write(Path(__file__),'scripts/c05.py')
with zipfile.ZipFile(P/'BB-WORLD-WL03-C05-atlas.zip') as z:assert z.testzip() is None
print([(r['region'],r['surfaces'],r['destinations']) for r in records]);print('ZIP', (P/'BB-WORLD-WL03-C05-atlas.zip').stat().st_size)
