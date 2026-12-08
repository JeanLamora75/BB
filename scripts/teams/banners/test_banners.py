"""Representative final integration test, using only the extracted delivery."""
from pathlib import Path
import sys,json,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from renderer import BannerRenderer
from catalogue import drawings
from placement_h03 import frame,placement
import motifs
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[3]
r=BannerRenderer(root);c=r.catalogue;out=root/'_bmad-output/test-artifacts/teams/banners';out.mkdir(parents=True,exist_ok=True)
assert len(c['shapes'])==8 and len(c['motifs'])==10 and len(drawings(c))==98
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for e in drawings(c):
 a=e['assets'];n=np.array(Image.open(root/a['neutral']).convert('RGBA'));d=np.array(Image.open(root/a['cutout']).convert('RGBA'));assert np.array_equal(n[:,:,3],d[:,:,3]);assert np.array_equal(n[:,:,0],n[:,:,1]) and np.array_equal(n[:,:,1],n[:,:,2]);assert sha(root/a['neutral'])==e['neutralSha256']==sha(root/a['emblem']);ms=[np.array(Image.open(root/a[k]).convert('L')) for k in ('maskPrimary','maskSecondary','maskProtected')];assert np.array_equal(sum(m.astype(int) for m in ms),np.where(n[:,:,3]>0,255,0));assert all(sha(root/a[k])==e['maskSha256'][role] for k,role in [('maskPrimary','primary'),('maskSecondary','secondary'),('maskProtected','protected')])
for b in c['shapes']:
 folder=(root/b['assets']['base']).parent;sh=motifs.load_shape(folder);base=np.array(Image.open(folder/'base.png').convert('RGBA'));assert np.array_equal(base[:,:,3],sh[0]);fr=frame(sh[0]);
 for e in drawings(c):
  x,y,w,h=placement(r.profiles[e['id'].lower()],fr);assert x>=0 and y>=0 and x+w<=1024 and y+h<=1024 and min(w,h)>0
cases=[]
for i,e in enumerate(['E001','E012','E018','E025','E035','E043','E057','E068','E078','E088']):cases.append((f'B{i%8+1:02}',f'M{i+1:02}',e,*([('#78302e','#dac39a'),('#304e75','#d4ad54'),('#3c5a3d','#ded3b6')][i%3])))
for i,n in enumerate(range(49,59)):cases.append((f'B{(i+3)%8+1:02}',f'M{(i+5)%10+1:02}',f'E{n:03}v',*([('#485b70','#607489'),('#704440','#92615b'),('#323232','#323232'),('#dac39a','#78302e')][i%4])))
try:
 font=ImageFont.truetype('DejaVuSans.ttf',17); title=ImageFont.truetype('DejaVuSans.ttf',27)
except OSError:font=title=ImageFont.load_default()
start=int(sys.argv[2]) if len(sys.argv)>2 else 0
stop=int(sys.argv[3]) if len(sys.argv)>3 else len(cases)
results=[]
for i,(b,m,e,p,s) in enumerate(cases):
 if not start<=i<stop:continue
 if i%10==0 or i==start:
  canvas=Image.new('RGB',(1400,820),'#27292e');d=ImageDraw.Draw(canvas);d.text((20,12),f'BB — Livraison H04 | assemblages {i+1}–{i+10}',fill='white',font=title)
 diag={};before=r.render(b,m,p,s);im=r.render(b,m,p,s,e,diagnostics=diag);a=np.array(before);z=np.array(im);folder=root/'assets/teams/banners/shapes'/b.lower();f=np.array(Image.open(folder/'fabric-mask.png').convert('L'));assert np.array_equal(a[:,:,3],z[:,:,3]);assert np.array_equal(a[f==0],z[f==0]);assert diag['changed_pixels']>0 and np.any(a!=z)
 box=im.getchannel('A').getbbox();im=im.crop(box);im.thumbnail((260,330),Image.Resampling.LANCZOS);x=i%5*280;y=55+(i%10//5)*380;canvas.paste(im,(x+(280-im.width)//2,y+(330-im.height)//2),im);d.text((x+140,y+345),f'{b} / {m} / {e}',font=font,fill='white',anchor='mm');d.text((x+140,y+368),f'{p} / {s}',font=font,fill='white',anchor='mm')
 results.append({'shape':b,'motif':m,'emblem':e,'palette':[p,s],'alpha_exact':True,'nontextile_exact':True,**diag});print(f'{i+1}/20 {b} {m} {e}',flush=True)
 if i%10==9 or i==stop-1:canvas.save(out/f'livraison-h04-assemblages-{i//10+1}-lot-{start}.jpg',quality=94,subsampling=0)
 (out/f'livraison-h04-lot-{start}.json').write_text(json.dumps(results,indent=2,ensure_ascii=False))
report={'stage':'LIVRAISON-H04','status':'passed','drawings':98,'masks':294,'shapes':8,'motifs':10,'geometry_checks':784,'renders':len(results),'variants_rendered':sum(x['emblem'].endswith('v') for x in results),'neutral_outline_activated':sum(x['neutral_used'] for x in results),'results':results,'limitations':['Echantillon non exhaustif de 20 assemblages, pas de test des 7840 combinaisons.','Intégration UI Portrait Lab non effectuée.','Les détails internes peuvent se confondre avec des couleurs identiques.']};(out/f'rapport-livraison-h04-lot-{start}.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print('PASS',report['renders'],flush=True)
