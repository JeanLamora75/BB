from pathlib import Path
import hashlib,json,zipfile
import numpy as np
from PIL import Image,ImageDraw
r=Path(__file__).parent; root=r/'elf_recovery_stage3';out=r/'elf_mouth_replay_04_06';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
base=Image.open(root/'gabarit/portrait_d_elfe_sans_visage_aux_oreilles_pointues.png').convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
expected=json.loads((root/'recovery_report.json').read_text())['missing_facial']; anchors=json.loads((r/'elf_ELF05_resolved/anchors.json').read_text())['assets']; script=(r/'elf_ELF04_refine.py').read_text();ns={};exec(script[script.index('points='):script.index('sha=lambda')],ns)
def asset(k):return Image.open(root/'facial/calques'/f'{k}.png').convert('RGBA')
def compose(*ls):
 im=base.copy()
 for l in ls:im=Image.alpha_composite(im,l)
 return im
board=Image.new('RGB',(960,3*160+28),'#eeeae6');d=ImageDraw.Draw(board)
for x,s in [(20,'Reference historique'),(250,'Reconstruction'),(490,'Masque essentiel'),(730,'Masque ouverture')]:d.text((x,8),s,fill='black')
por=Image.new('RGB',(768,3*256+30),'#eeeae6');pd=ImageDraw.Draw(por);records=[]
for j,i in enumerate(range(4,7)):
 k=f'B{i:02}';x0,y0,x1,y1=anchors[k]['alpha_bbox_512_exclusive']; contexts=[];X=[];Y=[]
 for e in range(11,15):
  for n in [1,2,3,8,9,10]:
   bg=compose(asset(f'E{e:02}'),asset(f'S{e:02}'),asset(f'N{n:02}')); sh=Image.open(r/f'elf_ELF07/E{e:02}_90.png').convert('RGB');xx=(i-1)*154+7;yy=(n-1)*164+3
   target=np.asarray(sh.crop((xx+x0-185,yy+y0-170,xx+x1-185,yy+y1-170)));X.append(np.asarray(bg)[y0:y1,x0:x1,:3]);Y.append(target);contexts.append((e,n,bg,target))
 X=np.array(X,dtype=float);Y=np.array(Y,dtype=float);xm=X.mean(0);ym=Y.mean(0);shape=xm.shape[:2];best=np.full(shape,np.inf);a=np.zeros(shape,np.uint8);rgb=np.zeros((*shape,3),np.uint8)
 for av in range(256):
  t=av/255;c=np.clip(np.rint((ym-(1-t)*xm)/max(t,1/255)),0,255);pred=np.rint((1-t)*X+t*c);err=((pred-Y)**2).sum((0,3));b=err<best;best[b]=err[b];a[b]=av;rgb[b]=c[b].astype(np.uint8)
 # Preserve flattened historical colors where the background does not constrain alpha; choose opaque on the historic essential polygon.
 upper,lower,seam=ns['points'][i-1];poly=Image.new('L',(x1-x0,y1-y0));ImageDraw.Draw(poly).polygon(upper+lower[::-1],fill=255);line=Image.new('L',poly.size);ImageDraw.Draw(line).line(seam,fill=255,width=5)
 change=np.any(np.any(X!=Y,axis=0),axis=2);invariant=np.sum((X-xm)**2,axis=(0,3))<1;opaque=(invariant| (np.asarray(poly)>0))&change;a[opaque]=255;rgb[opaque]=np.rint(ym[opaque]).astype(np.uint8);rgb[a==0]=0
 opening=np.where((np.asarray(line)>0)&((rgb.astype(float)@np.array([.299,.587,.114]))<115),a,0).astype(np.uint8);essential=np.maximum(np.where(np.asarray(poly)>0,a,0),opening).astype(np.uint8);a[essential>0]=255
 full=np.zeros((512,512,4),np.uint8);full[y0:y1,x0:x1,:3]=rgb;full[y0:y1,x0:x1,3]=a;layer=Image.fromarray(full);p=out/f'{k}-layer.png';layer.save(p)
 files={'layer':p};
 for name,m in [('essential',essential),('opening',opening)]:
  mfull=np.zeros((512,512),np.uint8);mfull[y0:y1,x0:x1]=m;mp=out/f'{k}-{name}.png';Image.fromarray(mfull).save(mp);files[name]=mp
 assert np.all(opening<=essential) and np.all(essential<=a) and np.all(a[essential>0]==255) and opening.any()
 diffs=[]
 for e,n,bg,target in contexts:
  actual=np.asarray(Image.alpha_composite(bg,layer))[y0:y1,x0:x1,:3];diffs.append(int(np.any(actual!=target,2).sum()))
 e,n,bg,target=contexts[0];actual=Image.alpha_composite(bg,layer).crop((x0,y0,x1,y1)).convert('RGB');d.text((4,28+j*160),k,fill='black')
 for xx,im in [(20,Image.fromarray(target)),(250,actual),(490,Image.fromarray(essential).convert('RGB')),(730,Image.fromarray(opening).convert('RGB'))]:board.paste(im.resize((205,100),Image.Resampling.NEAREST),(xx,50+j*160))
 for col,(e,n,h) in enumerate([(11,1,'H02'),(12,2,'H05'),(14,3,'H18')]):
  im=compose(asset(f'E{e:02}'),asset(f'S{e:02}'),asset(f'N{n:02}'),layer,Image.open(root/f'coiffures/calques/{h}.png').convert('RGBA')).resize((256,256),Image.Resampling.LANCZOS);por.paste(im,(col*256,j*256+30),im.getchannel('A'));pd.text((col*256+8,j*256+32),f'{k} E{e:02} {h}',fill='white',stroke_width=1,stroke_fill='black')
 records.append({'id':k,'historical_comparisons':len(diffs),'max_diff_pixels':max(diffs),'min_diff_pixels':min(diffs),'essential_pixels':int(np.count_nonzero(essential)),'opening_pixels':int(np.count_nonzero(opening)),'files':{name:{'sha256':sha(p),'historical_sha256':expected[f'calques/{k}.png' if name=='layer' else f'masques/{k}_{name}.png'],'exact':sha(p)==expected[f'calques/{k}.png' if name=='layer' else f'masques/{k}_{name}.png']} for name,p in files.items()}})
board.save(r/'elf_B04_B06_comparatif.png');por.save(r/'elf_B04_B06_assemblages.png');(out/'audit.json').write_text(json.dumps({'status':'candidate_pending_review','method':'inverse composition from historical ELF07 unscaled crops, historical ELF04 polygons, opaque fallback where alpha ambiguous','limitations':'original transparency not guaranteed; opening is closed seam proxy; no official V2 qualification','records':records},indent=2));print(json.dumps(records,indent=2))
with zipfile.ZipFile(r/'BB-elf-male-B04-B06-candidats.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in out.glob('*.png'):z.write(p,f'assets/portraits/species/elf/male/{"parts" if "layer" in p.name else "masks"}/mouths/candidates/recovery-v2/{p.name}')
 for p in [out/'audit.json',r/'elf_B04_B06_comparatif.png',r/'elf_B04_B06_assemblages.png']:z.write(p,f'_bmad-output/test-artifacts/portraits/elf-male/recovery/B04-B06-{p.name}')
 z.write(__file__,'scripts/portraits/elf-male/recovery/elf_mouth_replay_04_06.py')
with zipfile.ZipFile(r/'BB-elf-male-B04-B06-candidats.zip') as z:assert z.testzip() is None
