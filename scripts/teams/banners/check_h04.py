"""H04 comparisons. Usage: python check_h04.py COLLECTION_ROOT R02_C02_ROOT H03_ROOT OUTPUT_ROOT"""
from pathlib import Path
import sys,json,hashlib,importlib.util
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from recolor_emblems_r03 import colorize,apply_painted,paste
R,W,H,O=map(Path,sys.argv[1:]);sys.path.insert(0,str(W/'scripts/teams/banners'));sys.path.insert(0,str(H/'scripts/teams/banners'))
import motifs
from placement_h03 import placement,frame
BASE='assets/teams/banners';EV='_bmad-output/test-artifacts/teams/banners';E=O/EV;E.mkdir(parents=True,exist_ok=True)
records=json.loads((R/EV/'rapport-r03-collection.json').read_text())['results'];profiles={q['id']:q['profile'] for q in json.loads((H/BASE/'emblem-placement-h03.json').read_text())['profiles']}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
items={}
for q in records:
 folder=R/q['path']; files=[folder/'emblem-neutral.png']+[folder/f'mask-{n}.png' for n in ('primary','secondary','protected')]; hashes=[q['neutral_sha256']]+[q['mask_sha256'][n] for n in ('primary','secondary','protected')];assert all(sha(f)==h for f,h in zip(files,hashes));neutral=np.array(Image.open(files[0]).convert('RGBA'));ms=[np.array(Image.open(f).convert('L')) for f in files[1:]];assert np.array_equal(sum(m.astype(int) for m in ms),np.where(neutral[:,:,3]>0,255,0));items[q['id']]=(neutral,ms,q)
assert len(items)==98 and set(items)==set(profiles)
spec=importlib.util.spec_from_file_location('h03_reference',H/'scripts/teams/banners/recolor_emblems_r03.py');old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)
cases=[('E070','b07','m06','#704440','#92615b'),('E081','b08','m08','#485b70','#607489'),('E012','b04','m09','#3b4441','#4b5550'),('E057','b06','m09','#c4b8a1','#d8cbb1'),('E001','b01','m01','#78302e','#dac39a'),('E018','b02','m03','#304e75','#d4ad54'),('E035','b03','m07','#304e75','#d4ad54'),('E049','b05','m02','#78302e','#dac39a'),('E001','b01','m01','#323232','#323232')]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',25)
results=[]
for start in (0,4,8):
 group=cases[start:start+4];canvas=Image.new('RGB',(1260,((len(group)+1)//2)*400+54),'#27292e');d=ImageDraw.Draw(canvas);d.text((16,12),'BB — H04 | H03 / H04 • assemblages Pillow',font=title,fill='white')
 for i,(id,b,m,c1,c2) in enumerate(group):
  n,ms,q=items[id];folder=W/BASE/'shapes'/b;sh=motifs.load_shape(folder);wear=np.array(Image.open(folder/'wear-mask.png').convert('L'));geo=motifs.geometry(sh[0],sh[3],sh[2],b);ban=motifs.render(sh,motifs.load_motif(W/BASE/'motifs'/f'{m}.json'),c1,c2,geo=geo,wear=wear,shape_id=b);paint=colorize(n,ms,c2,c1);rect=placement(profiles[id],frame(sh[0]));di0={};di1={}
  h03,_=apply_painted(ban,sh,wear,paint,geo,(c1,c2),placement=rect,neutral_fallback=False,diagnostics=di0)
  reference_exact=None
  if start==4 and i==0:
   ref,_=old.apply_painted(ban,sh,wear,paint,geo,(c1,c2),placement=rect);reference_exact=bool(np.array_equal(np.array(ref),np.array(h03)));assert reference_exact
  h04,_=apply_painted(ban,sh,wear,paint,geo,(c1,c2),placement=rect,diagnostics=di1)
  orig=np.array(ban);a=np.array(h03);z=np.array(h04);assert np.array_equal(z[:,:,3],orig[:,:,3]) and np.array_equal(z[sh[0]==0],orig[sh[0]==0]);same=np.array_equal(a,z);assert same== (not di1['neutral_used']);x=i%2*630;y=54+i//2*400;d.text((x+315,y+10),f'{id} · {q["label"]} | {b.upper()} / {m.upper()}',font=font,fill='white',anchor='mt')
  for j,im in enumerate((h03,h04)):
   paste(canvas,im.crop(im.getchannel('A').getbbox()),x+j*315,y+35,308,330);lab='H03' if j==0 else ('H04 · neutre '+('clair' if di1['neutral_value']==224 else 'sombre') if di1['neutral_used'] else 'H04 · inchangé');d.text((x+j*315+157,y+381),lab,font=font,fill='white',anchor='mm')
  results.append({'id':id,'shape':b,'motif':m,'palette':[c1,c2],'h03':di0,'h04':di1,'h03_reference_exact':reference_exact,'alpha_exact':True,'nontextile_exact':True,'unchanged':same}); print(id,b,m,di1,flush=True); (E/'h04-progress.json').write_text(json.dumps(results,indent=2))
 canvas.save(E/f'h04-comparaison-{start//4+1}.jpg',quality=94,subsampling=0)
for q in records:
 folder=R/q['path'];assert sha(folder/'emblem-neutral.png')==q['neutral_sha256'];assert all(sha(folder/f'mask-{k}.png')==v for k,v in q['mask_sha256'].items())
active=[r for r in results if r['h04']['neutral_used']];summary={'bases_verified':98,'masks_verified':294,'pairs':len(results),'neutral_active':len(active),'unchanged':len(results)-len(active),'h03_reference_exact':sum(r['h03_reference_exact'] is True for r in results),'alpha_nontextile_exact':len(results),'mean_edge_delta_h03_active':float(np.mean([r['h03']['edge_mean_luma_delta'] for r in active])),'mean_edge_delta_h04_active':float(np.mean([r['h04']['edge_mean_luma_delta'] for r in active]))}
(E/'rapport-h04.json').write_text(json.dumps({'stage':'H04','status':'candidate','summary':summary,'results':results,'limitations':['Edge delta is a mean absolute sRGB luma difference vs unpainted banner on sampled contour pixels, not a standardized visibility score.','Neutral outline is conditional and follows existing cloth relief/wear; no extra user-selectable team colour.','Representative render tests, not exhaustive. Equal team colours can still erase internal colour distinctions.']},ensure_ascii=False,indent=2)+'\n');print(summary,flush=True)
