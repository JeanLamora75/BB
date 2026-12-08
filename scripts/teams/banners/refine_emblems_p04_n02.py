import argparse, io, json, zipfile, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
BASE='assets/teams/banners/emblems'
EVID='_bmad-output/test-artifacts/teams/banners'
CHANGES={49:'Luminosité des spirales harmonisée par une courbe douce.',52:'Contraste du lion rapproché de la collection, avec des noirs préservés.',55:'Anciens pigments rouges éclaircis, sans effacer les traces de pinceau.',56:'Contraste du pelage renforcé.',57:'Lisibilité des détails internes du crâne et des os renforcée.'}
def smooth(x,a,b):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def sha(b):return hashlib.sha256(b).hexdigest()
def load(z,p):return np.array(Image.open(io.BytesIO(z.read(p))))
def refine(i,a,role):
 y=a[:,:,0].astype(np.float32);w=role.astype(np.float32)/255
 # Preserve black ink, keep highlights below clipping and use continuous weights.
 accent=w*smooth(y,42,82)*(1-smooth(y,215,250))
 # Gentle contrast curves, bounded away from pure black and white.
 contrast=lambda pivot,strength: strength*(y-pivot)*smooth(y,15,45)*(1-smooth(y,218,252))
 if i==49:delta=9*smooth(y,50,130)*(1-smooth(y,185,245))+contrast(175,-.10)
 elif i==52:delta=8*smooth(y,5,28)*(1-smooth(y,75,135))-5*smooth(y,165,205)*(1-smooth(y,220,252))
 elif i==55:delta=48*w*smooth(y,40,75)*(1-smooth(y,170,235))
 elif i==56:delta=contrast(172,.32)+5*smooth(y,120,165)*(1-smooth(y,218,252))
 elif i==57:delta=contrast(162,.30)
 else:return a.copy()
 new=np.rint(np.clip(y+delta,0,255)).astype(np.uint8)
 new[a[:,:,3]==0]=a[:,:,0][a[:,:,3]==0]
 return np.dstack((new,new,new,a[:,:,3]))
def preview(c,im,x,y,w,h,scale=None):
 im=Image.fromarray(im).convert('RGBA');im.thumbnail((w,h),Image.Resampling.LANCZOS);c.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2),im)
def run(n01,d02,root):
 ev=root/EVID;ev.mkdir(parents=True,exist_ok=True);drafts=ev/'p04-n02-role-drafts';drafts.mkdir(exist_ok=True)
 rows=[];images=[]
 with zipfile.ZipFile(n01) as z,zipfile.ZipFile(d02) as d:
  assert z.testzip() is None and d.testzip() is None
  old=json.loads(z.read(EVID+'/rapport-p04-n01.json')); assert len(old['results'])==10; assert sha(d02.read_bytes())==old['input_sha256']
  for i,item in enumerate(old['results'],49):
   id=f'e{i:03}';p=f'{BASE}/{id}/emblem.png';op=f'{BASE}/{id}/cutout.png';rp=f'{EVID}/p04-n01-role-drafts/{id}.png'
   a=load(z,p);orig=load(d,op);role=load(z,rp);assert sha(d.read(op))==item['source_sha256'];assert sha(z.read(p))==item['output_sha256'];assert np.array_equal(a[:,:,3],orig[:,:,3]);assert np.array_equal(orig[:,:,:3],load(d,f'{BASE}/{id}/source.png')[:,:,:3]);assert np.all(role[a[:,:,3]==0]==0)
   new=refine(i,a,role);dest=root/p;dest.parent.mkdir(parents=True,exist_ok=True)
   if i in CHANGES:Image.fromarray(new).save(dest,optimize=True)
   else:dest.write_bytes(z.read(p))
   (drafts/f'{id}.png').write_bytes(z.read(rp));saved=np.array(Image.open(dest));assert np.array_equal(saved[:,:,3],orig[:,:,3]);assert np.array_equal(saved[:,:,0],saved[:,:,1]) and np.array_equal(saved[:,:,1],saved[:,:,2]);assert saved.shape==a.shape
   v=orig[:,:,3]>0;delta=saved[:,:,0].astype(int)-a[:,:,0].astype(int);changed=int(np.count_nonzero(delta[v]));assert bool(changed)==(i in CHANGES);assert (dest.read_bytes()==z.read(p))==(i not in CHANGES)
   rows.append(dict(id=id.upper(),label=item['label'],correction=CHANGES.get(i,'Inchangé'),size=[a.shape[1],a.shape[0]],alpha_identical=True,gray_exact=True,changed_visible_pixels=changed,mean_visible_delta=round(float(delta[v].mean()),2),source_sha256=sha(d.read(op)),n01_sha256=sha(z.read(p)),n02_sha256=sha(dest.read_bytes()),role_draft_unchanged=(drafts/f'{id}.png').read_bytes()==z.read(rp)))
   images.append((a,saved,id.upper(),item['label'],orig))
 font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',28)
 for tag,bg,fg in [('clair',(232,230,224),(35,35,35)),('sombre',(40,41,43),(235,235,235))]:
  c=Image.new('RGB',(1750,610),bg);dr=ImageDraw.Draw(c);dr.text((24,16),'BB — P04-N02 | Neutralisation harmonisée',font=title,fill=fg)
  for k,(_,im,id,label,_) in enumerate(images):
   x=k%5*350;y=65+k//5*270;preview(c,im,x+10,y,330,230);dr.text((x+175,y+240),f'{id} · {label}',font=font,fill=fg,anchor='mm')
  c.save(ev/f'p04-n02-{tag}.jpg',quality=95,subsampling=0)
 c=Image.new('RGB',(1500,1420),(232,230,224));dr=ImageDraw.Draw(c);dr.text((22,15),'BB — P04-N02 | Comparaison ciblée des 5 corrections',font=title,fill=(30,30,30))
 for col,s in enumerate(['D02 — source peinte','N01 — première passe','N02 — seconde passe']):dr.text((390+col*440,62),s,font=font,fill=(30,30,30),anchor='mm')
 for k,i in enumerate(CHANGES):
  a,b,id,label,orig=images[i-49];y=88+k*264;dr.text((18,y+12),id,font=font,fill=(30,30,30));dr.text((18,y+40),label,font=font,fill=(30,30,30))
  for col,im in enumerate([orig,a,b]):preview(c,im,180+col*440,y,420,245)
  if k<4:dr.line((15,y+255,1485,y+255),fill=(190,190,185),width=1)
 c.save(ev/'p04-n02-comparaison.jpg',quality=95,subsampling=0)
 report=dict(stage='P04-N02',status='candidate',inputs={'n01':n01.name,'d02':d02.name},method='Courbes tonales par emblème, accent pondéré par le masque préparatoire N01. Aucun redessin, aucun changement alpha, aucun rééchantillonnage des PNG.',checks={'count':len(rows),'alpha_exact':sum(x['alpha_identical'] for x in rows),'gray_exact':sum(x['gray_exact'] for x in rows),'unchanged_png':sum(x['n01_sha256']==x['n02_sha256'] for x in rows),'corrected_png':sum(x['changed_visible_pixels']>0 for x in rows),'draft_masks_unchanged':sum(x['role_draft_unchanged'] for x in rows)},results=rows,limitations='Les masques restent préparatoires, aucun test de recoloration définitive. Les défauts de détourage D02 sont inchangés. Le contraste ne permet pas de récupérer les détails rendus transparents lors du détourage.')
 (ev/'rapport-p04-n02.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('n01',type=Path);p.add_argument('d02',type=Path);p.add_argument('output',type=Path);args=p.parse_args();run(args.n01,args.d02,args.output)
