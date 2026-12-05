from pathlib import Path
import hashlib,json,zipfile,io
import numpy as np
from PIL import Image,ImageDraw
r=Path('/mnt/data');out=r/'elf_nose_replay_04_07';out.mkdir(exist_ok=True)
root=r/'elf_recovery_stage3'; sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
base=Image.open(r/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png').convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
audit=json.loads((r/'elf_ELF06D_audit.json').read_text()); hist={v['id']:v for v in audit['assets']}; anchors=json.loads((r/'elf_ELF05_resolved/anchors.json').read_text())['assets']
def asset(k):return Image.open(root/'facial/calques'/f'{k}.png').convert('RGBA')
def compose(*ls):
 im=base.copy()
 for l in ls:im=Image.alpha_composite(im,l)
 return im
# Historical ELF-07 sheets contain unscaled 140x140 crops from actual compositions.
crop=(185,170,325,310); board=Image.new('RGB',(800,4*150+30),'#eeeae6');d=ImageDraw.Draw(board);d.text((80,7),'Historique E11 S11',fill='black');d.text((340,7),'Reconstruction Pillow',fill='black');d.text((610,7),'Support alpha',fill='black')
por=Image.new('RGB',(1024,280),'#eeeae6');pd=ImageDraw.Draw(por);records=[]
for i in range(4,8):
 k=f'N{i:02}';x0,y0,x1,y1=anchors[k]['alpha_bbox_512_exclusive']; bg=compose(asset('E11'),asset('S11'),asset('B01')); b=np.asarray(bg)[y0:y1,x0:x1,:3]; ref=r/'elf_ELF07/E11_90.png'; sheet=Image.open(ref).convert('RGB'); target=np.asarray(sheet.crop((7+x0-185,(i-1)*164+3+y0-170,7+x1-185,(i-1)*164+3+y1-170))); changed=np.any(target!=b,2)
 # Recover a shared layer from four exact eye/brow contexts, excluding mouth-affected pixels.
 backgrounds=[];targets=[]
 for e in range(11,15):
  backgrounds.append(np.asarray(compose(asset(f'E{e:02}'),asset(f'S{e:02}')))[y0:y1,x0:x1,:3].astype(float))
  sh=Image.open(r/f'elf_ELF07/E{e:02}_90.png').convert('RGB');targets.append(np.asarray(sh.crop((7+x0-185,(i-1)*164+3+y0-170,7+x1-185,(i-1)*164+3+y1-170))).astype(float))
 X=np.stack(backgrounds);Y=np.stack(targets); mouth=np.asarray(asset('B01'))[y0:y1,x0:x1]; ma=mouth[:,:,3:4].astype(float)/255; Y=np.clip((Y-ma*mouth[None,:,:,:3]) / np.maximum(1-ma,1/255),0,255)
 Xmean=X.mean(0);Ymean=Y.mean(0);xc=X-Xmean;yc=Y-Ymean;variance=np.sum(xc*xc,axis=(0,3));slope=np.clip(np.sum(xc*yc,axis=(0,3))/np.maximum(variance,1),0,1)
 # Search all quantized alpha values for minimum squared residual across backgrounds; prefer transparent solution in unchanged areas.
 best=np.full(variance.shape,np.inf);best_a=np.zeros(variance.shape,np.uint8);best_rgb=np.zeros((*variance.shape,3),np.uint8)
 for av in range(256):
  t=av/255;rgb=np.clip(np.rint((Ymean-(1-t)*Xmean)/max(t,1/255)),0,255);pred=np.rint((1-t)*X+t*rgb);pred=np.rint(pred*(1-ma)+mouth[None,:,:,:3]*ma);orig=np.stack(targets);err=np.sum((pred-orig)**2,axis=(0,3));better=err<best;best[better]=err[better];best_a[better]=av;best_rgb[better]=rgb[better].astype(np.uint8)
 # Keep the more opaque solution in invariant contexts when the reconstructed color is otherwise ambiguous.
 invariant=variance<1; changed=np.any(np.any(np.stack(targets)!=np.rint(X*(1-ma)+mouth[None,:,:,:3]*ma),axis=0),axis=2); opaque=invariant&changed&(ma[:,:,0]==0);best_a[opaque]=255;best_rgb[opaque]=np.rint(Ymean[opaque]).astype(np.uint8)
 best_rgb[best_a==0]=0;a=np.zeros((512,512,4),np.uint8);a[y0:y1,x0:x1,:3]=best_rgb;a[y0:y1,x0:x1,3]=best_a;changed=best_a>0;layer=Image.fromarray(a);p=out/f'{k}-layer.png';layer.save(p)
 actual=compose(asset('E11'),asset('S11'),layer,asset('B01')); actuala=np.asarray(actual); diff=int(np.any(actuala[y0:y1,x0:x1,:3]!=target,2).sum()); checks={}
 for e in range(11,15):
  ref2=Image.open(r/f'elf_ELF07/E{e:02}_90.png').convert('RGB'); t=np.asarray(ref2.crop((7+x0-185,(i-1)*164+3+y0-170,7+x1-185,(i-1)*164+3+y1-170))); v=np.asarray(compose(asset(f'E{e:02}'),asset(f'S{e:02}'),layer,asset('B01')))[y0:y1,x0:x1,:3]; checks[f'E{e:02}']=int(np.any(v!=t,2).sum())
 yy=30+(i-4)*150;d.text((8,yy+40),k,fill='black');
 for x,v in [(80,Image.fromarray(target)),(340,Image.fromarray(actuala[y0:y1,x0:x1,:3])),(610,Image.fromarray(changed.astype('uint8')*255).convert('RGB'))]:board.paste(v.resize((104,134),Image.Resampling.NEAREST),(x,yy))
 im=compose(asset('E11'),asset('S11'),layer,asset('B02'),Image.open(root/'coiffures/calques/H02.png').convert('RGBA')); im=im.resize((256,256),Image.Resampling.LANCZOS);por.paste(im,((i-4)*256,24),im.getchannel('A'));pd.text(((i-4)*256+8,4),k,fill='black')
 records.append({'id':k,'sha256':sha(p),'historical_sha256':hist[k]['sha256'],'exact':sha(p)==hist[k]['sha256'],'bbox': [x0,y0,x1,y1],'support_pixels':int(changed.sum()),'reference_diff_pixels':diff,'other_reference_diff_pixels':checks})
board.save(r/'elf_N04_N07_comparatif.png');por.save(r/'elf_N04_N07_assemblages.png');(out/'audit.json').write_text(json.dumps({'status':'candidate_pending_artistic_and_technical_validation','method':'unscaled flattened historical ELF-07 crops, multi-context inverse alpha estimation within historical alpha bbox; opaque fallback for invariant background','limitations':'original alpha not restored; other eye contexts may differ; no official V2 qualification','references':{f'E{i:02}':sha(r/f'elf_ELF07/E{i:02}_90.png') for i in range(11,15)},'records':records},indent=2)); print(json.dumps(records,indent=2))
with zipfile.ZipFile(r/'BB-elf-male-N04-N07-candidats.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in out.glob('*.png'):z.write(p,f'assets/portraits/species/elf/male/parts/noses/candidates/recovery-v2/{p.name}')
 for p in [out/'audit.json',r/'elf_N04_N07_comparatif.png',r/'elf_N04_N07_assemblages.png']:z.write(p,f'_bmad-output/test-artifacts/portraits/elf-male/recovery/N04-N07-{p.name}')
 z.write(__file__,'scripts/portraits/elf-male/recovery/elf_nose_replay_04_07.py')
with zipfile.ZipFile(r/'BB-elf-male-N04-N07-candidats.zip') as z:assert z.testzip() is None
