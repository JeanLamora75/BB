from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont
import csv,json,hashlib,struct,re,xml.etree.ElementTree as ET
import numpy as np
P=Path('/mnt/data'); sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
rows=list(csv.DictReader(open(P/'WL03-B06-audit.csv'))); ns='{http://www.w3.org/2000/svg}'; src=P/'WL03-1b-regions.svg'; root=ET.parse(src).getroot(); hashes=[]; count=verts=0
for g in root:
 if not g.get('id','').startswith('region-R'):continue
 h=2166136261
 def put(v):
  global h
  h=((h^v)*16777619)&0xffffffff
 for p in g.findall(ns+'path'):
  count+=1
  for ring in re.split(r'M\s*',p.get('d'))[1:]:
   for xy in re.findall(r'(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)',ring):
    verts+=1
    for n in xy:
     for b in struct.pack('>d',float(n)):put(b)
   put(249)
  put(250)
 hashes.append(h)
w=json.loads((P/'WL03-B06-V3-controle.json').read_text()); r=json.loads((P/'WL03-B07-V3-controle.json').read_text()); assert hashes==w['region_hashes_github'] and count==222 and verts==8305
assert sha(src)==w['local_svg_sha256_before_after']==r['svg_sha256_unchanged']; assert sha(P/'WL02-destinations-50.csv')==r['csv_sha256_unchanged']
# Preserve approved originals; evaluate seams and alpha and make a comparison board.
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; f=ImageFont.truetype(font,18); small=ImageFont.truetype(font,13); big=ImageFont.truetype(font,30)
board=Image.new('RGB',(1400,1740),'#e7d8b8'); d=ImageDraw.Draw(board);d.text((24,16),'B08 — Bibliothèque graphique : contrôle sur deux fonds',font=big,fill='#38291f')
results=[]
for i,row in enumerate(rows):
 p=P/row['source']; im=Image.open(p); im.load(); assert sha(p)==row['sha256']; x=20+(i%4)*345;y=65+(i//4)*208
 d.text((x,y),row['id'],font=f,fill='#38291f'); a=np.asarray(im); rec={'id':row['id'],'source':row['source'],'sha256':sha(p),'dimensions':im.size,'mode':im.mode,'bytes':p.stat().st_size}
 if im.mode=='RGBA':
  al=a[:,:,3];rec.update(alpha_zero_pct=round(float((al==0).mean()*100),2),alpha_1_219_pct=round(float(((al>0)&(al<220)).mean()*100),2)); box=im.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); thumb=im.crop(box);thumb.thumbnail((158,145));
  for j,c in enumerate(['#eddbad','#315762']):
   bg=Image.new('RGBA',(159,150),c);bg.alpha_composite(thumb,((159-thumb.width)//2,(150-thumb.height)//2));board.paste(bg.convert('RGB'),(x+j*161,y+26))
  rec['status']='excluded' if row['id'] in ['B03-F06','B03-F08'] else 'candidate'
 else:
  b=a.astype(float);rec['seam_mean_rgb_abs']=[round(float(np.abs(b[:,0]-b[:,-1]).mean()),2),round(float(np.abs(b[0]-b[-1]).mean()),2)]; thumb=ImageOps.fit(im,(320,150));board.paste(thumb,(x,y+26));rec['status']='candidate; seams not certified'
 d.text((x,y+180), 'À corriger — exclu' if rec['status']=='excluded' else f'{im.width} × {im.height} · {im.mode}',font=small,fill='#932d23' if rec['status']=='excluded' else '#38291f');results.append(rec)
board.save(P/'WL03-B08-bibliotheque.png')
# Static screen-scale checks with exact final renders (no layout simulation).
board=Image.new('RGB',(1500,1240),'#e7d8b8');d=ImageDraw.Draw(board);d.text((25,16),'B08 — Comparaison des cartes V3 validées',font=big,fill='#38291f')
for i,(name,file) in enumerate([('Monde — B06-V3','WL03-B06-V3-monde.png'),('Pacifique — B07-V3','WL03-B07-V3-pacifique.png')]):
 im=Image.open(P/file); im.thumbnail((720,820)); x=20+i*750;d.text((x,65),name,font=f,fill='#38291f');board.paste(im,(x+(720-im.width)//2,95)); orig=Image.open(P/file); orig.thumbnail((390,300));board.paste(orig,(x+(720-orig.width)//2,930));d.text((x,905),'Réduction statique — aperçu compact',font=small,fill='#38291f')
board.save(P/'WL03-B08-cartes.png')
report={'source_commit':w['source_commit'],'source_blob':w['source_blob'],'geometry':{'surfaces':count,'vertices':verts,'fingerprints':hashes,'svg_sha256':sha(src),'destinations_sha256':sha(P/'WL02-destinations-50.csv'),'comparison':'previously retrieved GitHub fingerprints'},'resources':results,'maps':[{'file':n,'sha256':sha(P/n),'dimensions':Image.open(P/n).size,'bytes':(P/n).stat().st_size} for n in ['WL03-B06-V3-monde.png','WL03-B07-V3-pacifique.png']],'status':'exploratory; no BB-GFX V2 certification; no interactive tests'}
(P/'WL03-B08-controle.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));print('verified',len(results),count,verts, 'bytes',sum(a['bytes'] for a in results));print([(a['id'],a.get('seam_mean_rgb_abs')) for a in results[:4]])
