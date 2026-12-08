"""Run against R03 collection and R02/C02 extracted roots.
Usage: python check_h03.py COLLECTION_ROOT R02_C02_ROOT OUTPUT_ROOT
"""
from pathlib import Path
import sys,json,hashlib,os
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from placement_h03 import profile,frame,placement
from recolor_emblems_r03 import colorize,apply_painted,paste
R,W,O=map(Path,sys.argv[1:]);sys.path.insert(0,str(W/'scripts/teams/banners'));import motifs
EV='_bmad-output/test-artifacts/teams/banners';BASE='assets/teams/banners';E=O/EV;E.mkdir(parents=True,exist_ok=True)
records=json.loads((R/EV/'rapport-r03-collection.json').read_text())['results'];shapes={};meta=[];checks=[];profiles={};items={}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for b in range(1,9):
 key=f'b{b:02}';folder=W/BASE/'shapes'/key;sh=motifs.load_shape(folder);wear=np.array(Image.open(folder/'wear-mask.png').convert('L'));geo=motifs.geometry(sh[0],sh[3],sh[2],key);shapes[key]=(sh,wear,geo,frame(sh[0]))
for q in records:
 folder=R/q['path'];neutral=np.array(Image.open(folder/'emblem-neutral.png').convert('RGBA'));a=neutral[:,:,3];assert sha(folder/'emblem-neutral.png')==q['neutral_sha256'];masks=[]
 for name in ['primary','secondary','protected']:
  f=folder/f'mask-{name}.png';assert sha(f)==q['mask_sha256'][name];masks.append(np.array(Image.open(f).convert('L')))
 assert np.array_equal(sum(m.astype(int) for m in masks),np.where(a>0,255,0));p=profile(a);profiles[q['id']]=p;items[q['id']]=(neutral,masks,q)
 for b,(sh,wear,geo,fr) in shapes.items():
  x,y,w,h=placement(p,fr);a2=np.asarray(Image.fromarray(a).crop(tuple(p['bbox'])).resize((w,h),Image.Resampling.LANCZOS),dtype=float)/255
  assert 0<=x<x+w<=1024 and 0<=y<y+h<=1024
  visible=(a2*sh[0][y:y+h,x:x+w]/255).sum()/a2.sum()
  x0,y0,fw,fh=fr;old_k=min(.68*fw/p['width'],.4*fh/p['height']);old_mass=p['mass']*old_k**2/(fw*fh)
  checks.append({'id':q['id'],'shape':b,'rect':[x,y,w,h],'cloth_retention':round(float(visible),4),'old_area_ratio':round(float(old_mass),5),'area_ratio':round(float(a2.sum()/(fw*fh)),5)})
 meta.append({'id':q['id'],'path':q['path'],'profile':p})
assert len(checks)==784 and len(meta)==98
pout=O/BASE/'emblem-placement-h03.json';pout.parent.mkdir(parents=True,exist_ok=True);pout.write_text(json.dumps({'stage':'H03','status':'candidate','units':'source pixels; frame in R02 canvas pixels','profiles':meta},indent=2,ensure_ascii=False)+'\n')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',25)
cases=[('E001','b01','m01','#78302e','#dac39a'),('E018','b02','m03','#304e75','#d4ad54'),('E035','b03','m07','#304e75','#d4ad54'),('E012','b04','m09','#3c5a3d','#ded3b6'),('E049','b05','m02','#78302e','#dac39a'),('E057','b06','m09','#3c5a3d','#ded3b6'),('E070','b07','m06','#704440','#92615b'),('E081','b08','m08','#485b70','#607489'),('E050V','b08','m10','#304e75','#d4ad54')]
render_checks=[]
for start in (0,6):
 canvas=Image.new('RGB',(1260,((len(cases[start:start+6])+1)//2)*400+54),'#27292e');d=ImageDraw.Draw(canvas);d.text((16,12),'BB — H03 | Avant / après • assemblages Pillow',font=title,fill='white')
 for i,(id,b,m,c1,c2) in enumerate(cases[start:start+6]):
  neutral,ms,q=items[id];sh,wear,geo,fr=shapes[b];ban=motifs.render(sh,motifs.load_motif(W/BASE/'motifs'/f'{m}.json'),c1,c2,geo=geo,wear=wear,shape_id=b);paint=colorize(neutral,ms,c2,c1);new=placement(profiles[id],fr)
  x=(i%2)*630;y=54+(i//2)*400;d.text((x+315,y+10),f'{id} · {q["label"]} | {b.upper()} / {m.upper()}',font=font,fill='white',anchor='mt')
  for j,rect in enumerate((None,new)):
   im,changed=apply_painted(ban,sh,wear,paint,geo,(c1,c2),placement=rect);arr=np.array(im);before=np.array(ban);assert changed>0 and np.array_equal(arr[:,:,3],before[:,:,3]) and np.array_equal(arr[sh[0]==0],before[sh[0]==0]);paste(canvas,im.crop(im.getchannel('A').getbbox()),x+j*315,y+35,308,330);d.text((x+j*315+157,y+381),['R03','H03'][j],font=font,fill='white',anchor='mm');render_checks.append({'id':id,'shape':b,'motif':m,'palette':[c1,c2],'stage':['R03','H03'][j],'changed_pixels':changed,'alpha_exact':True,'nontextile_exact':True})
  print('rendered',id,flush=True)
 canvas.save(E/f'h03-comparaison-{start//6+1}.jpg',quality=94,subsampling=0)
old=np.array([c['old_area_ratio'] for c in checks]);new=np.array([c['area_ratio'] for c in checks]);ret=np.array([c['cloth_retention'] for c in checks]);summary={'placements':len(checks),'source_hashes_verified':len(meta)*4,'render_checks':len(render_checks),'old_area_cv':float(old.std()/old.mean()),'new_area_cv':float(new.std()/new.mean()),'retention_min':float(ret.min()),'retention_median':float(np.median(ret)),'old_area_median':float(np.median(old)),'new_area_median':float(np.median(new))}
(E/'rapport-h03.json').write_text(json.dumps({'stage':'H03','status':'candidate','summary':summary,'placements':checks,'renders':render_checks,'limitations':['Geometric coverage checks for all placements, not full renders.','Close palette cannot guarantee contrast with two colours only.','No alteration to R03 source assets or masks.']},ensure_ascii=False,indent=2)+'\n');print(summary,flush=True)
