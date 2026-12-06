import sys,json,csv,hashlib,itertools,collections
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageChops
import numpy as np
from skin_residual_masks import POLYGONS
root,prior,out=map(Path,sys.argv[1:4]); out.mkdir(parents=True,exist_ok=True)
D=Path('scripts/portraits/v2/dwarf/nain-06d');old=prior/D; dst=out/'scripts/portraits/v2/dwarf/nain-06d-residual';dst.mkdir(parents=True,exist_ok=True)
# Load exact previous composition, excluding its execution loop.
saved=sys.argv[:];src=old/'verify.py';sys.argv=[str(src),str(root),str(prior),str(old/'lip-reference'),str(dst)];env={};exec(compile(src.read_text().split('font=ImageFont.truetype')[0],str(src),'exec'),env);sys.argv=saved
L,patch,pa,prot,hp,hr,R,new,bases,face,compose,C,contexts,H,P,verified=[env[k] for k in ('L','patch','pa','prot','hp','hr','R','new','bases','face','compose','C','contexts','H','P','verified')];shift=env['shift'];apply=env['s']['apply'];sha=env['sha']
A=root/'assets/portraits/species/dwarf/male';prefix=Path('assets/portraits/species/dwarf/male-skin-v1');md=out/prefix;md.mkdir(parents=True,exist_ok=True)
masks={};tints={};stats={};font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
for k in H+P:
 im=L[k]; a=np.asarray(im);alpha=a[:,:,3];poly=Image.new('L',im.size);d=ImageDraw.Draw(poly)
 for pts in POLYGONS.get(k,[]):d.polygon(pts,fill=255)
 f='hair' if k in H else 'facial-hair';maskdir=A/'masks'/f
 # Old recolor mask is preserved; new skin region is independently versioned.
 if k in H:
  protect=hp[k]>0;oldrec=np.asarray(Image.open(maskdir/(k+('-recolor-nain02h.png' if k=='H04' else '-recolor-candidate.png'))))>0
 else:
  protect=np.asarray(Image.open(maskdir/(k+'-metal-nain02f.png')))>0;oldrec=np.asarray(Image.open(maskdir/(k+'-recolor-nain02f.png')))>0
 red,green,blue=[a[:,:,i].astype(float) for i in range(3)];sel=(np.asarray(poly)>0)&(alpha>0)&~protect&(red>=115)&(green>=.43*red)&(blue>=.18*red)&(red>green+8)&(green>blue+6)
 m=np.where(sel,alpha,0).astype('uint8'); masks[k]=m; assert not np.any(sel&protect);assert np.all(m<=alpha)
 if sel.any():Image.fromarray(m).save(md/(k+'-residual-skin-nain06d.png'))
 stats[k]={'mask_pixels':int(sel.sum()),'overlap_legacy_hair_color_mask':int((sel&oldrec).sum()),'protected_overlap':0,'palettes':{}}
 for c in C:
  t=apply(im,Image.fromarray(m),c) if sel.any() else im.copy();v=np.asarray(t);assert np.array_equal(v[:,:,3],alpha);assert np.array_equal(v[~sel],a[~sel]);assert np.array_equal(v[protect],a[protect]);tints[c,k]=t;stats[k]['palettes'][c]=int(np.any(v!=a,axis=2).sum());assert c!='C00' or t.tobytes()==im.tobytes()
# Keep historical alpha and C/D/N patch ordering, substitute RGB only on skin support.
def corrected(f,c,ids,h,k):
 e,n,b,z=ids;ba=pa[k].copy();beard=tints[c,k];portrait=Image.alpha_composite(f,beard);entry=patch[k,n,b]
 if entry:
  box,bl,cp,npiece,*_=entry;x,y,X,Y=box;ba[y:Y,x:X]=np.asarray(bl.getchannel('A'));v=beard.crop(box);v.putalpha(bl.getchannel('A'));after=Image.alpha_composite(f.crop(box),v)
  if cp is not None:
   v=shift(new[c][b],R['mouth_offsets'][n+'/'+b]).crop(box);v.putalpha(cp.getchannel('A'));after.alpha_composite(v)
  if npiece is not None:
   v=new[c][n].crop(box);v.putalpha(npiece.getchannel('A'));after.alpha_composite(v)
  portrait.paste(after,box[:2])
 hair=tints[c,h].copy();ha=np.asarray(hair.getchannel('A'));method=hr.get(h+'/'+k,'A')
 if method!='A':
  region=((ha>0)&(ba>0)&(hp[h]==0)) if method=='B' else ((ha>0)&(prot[k]>0)&(hp[h]==0));alpha=np.round(ha*(1-.8*ba.astype(float)/255*region)).astype('uint8') if method=='B' else np.where(region,0,ha).astype('uint8');hair.putalpha(Image.fromarray(alpha))
 return Image.alpha_composite(portrait,hair)
refs={(r['color'],r['eyes'],r['nose'],r['mouth'],r['brows'],r['hair'],r['beard']):r['rgba_sha256'] for r in csv.DictReader((old/'portraits.csv').open())}
counts=collections.Counter();samples={};targets=[(h,'P02') for h in H if masks[h].any()]+[('H01',k) for k in P if masks[k].any()]
if '--resume-boards' in sys.argv:
 rows=list(csv.DictReader((dst/'portraits.csv').open()));assert len(rows)==len(refs)==3168
 keys=set()
 for r in rows:
  key=tuple(r[k] for k in ('color','eyes','nose','mouth','brows','hair','beard'));assert key not in keys;keys.add(key);assert refs[key]==r['before_sha256'];n=int(r['changed_pixels']);counts['total']+=1;counts['changed']+=n>0;counts['changed_pixels']+=n;counts['C00_identical']+=r['color']=='C00';assert r['color']!='C00' or r['before_sha256']==r['after_sha256']
 ids=contexts[0]
 for c in ('C01','C03','C05'):
  fs=face(bases[c],new[c],{'ids':ids})
  for h,k in targets:samples[h,k,c]=(compose(fs,c,ids,h,k),corrected(fs,c,ids,h,k))
else:
 with (dst/'portraits.csv').open('w') as f:
  w=csv.writer(f);w.writerow(['color','eyes','nose','mouth','brows','hair','beard','before_sha256','after_sha256','changed_pixels'])
  for ids in contexts:
   for c in C:
    fs=face(bases[c],new[c],{'ids':ids})
    for h,k in itertools.product(H,P):
     a=compose(fs,c,ids,h,k);b=corrected(fs,c,ids,h,k);ha=sha(a.tobytes());hb=sha(b.tobytes());assert ha==refs[c,*ids,h,k];x=np.asarray(a);y=np.asarray(b);delta=np.any(x!=y,axis=2);assert np.array_equal(x[:,:,3],y[:,:,3]);assert not np.any(delta&~((masks[h]>0)|(masks[k]>0)));assert c!='C00' or ha==hb
     counts['total']+=1;counts['changed']+=bool(delta.any());counts['C00_identical']+=c=='C00';counts['changed_pixels']+=int(delta.sum());w.writerow([c,*ids,h,k,ha,hb,int(delta.sum())]);
     if ids==contexts[0] and (h,k) in targets and c in ('C01','C03','C05'):samples[h,k,c]=(a,b)
  print(dict(counts),flush=True)
# All ten affected layers: five alternative skins as isolated native crops, plus complete before/after portraits in three representative skins.
for page in range((len(targets)+3)//4):
 subset=targets[page*4:page*4+4];board=Image.new('RGB',(6*256,45+len(subset)*280),'#e9e7e4');d=ImageDraw.Draw(board)
 for j,c in enumerate(('C01','C03','C05')):d.text((j*512+12,12),c+'   AVANT                 APRES',font=font,fill='black')
 for i,(h,k) in enumerate(subset):
  y=45+i*280;d.text((12,y),h+'/'+k,font=font,fill='black')
  for j,c in enumerate(('C01','C03','C05')):
   for q,im in enumerate(samples[h,k,c]):board.paste(im.convert('RGB').resize((256,256),Image.Resampling.LANCZOS),(j*512+q*256,y+22))
 board.save(dst/f'comparatifs-{page+1}.png')
# Native crops for semantic review, overlay candidate skin in green.
keys=[k for k in H+P if masks[k].any()];board=Image.new('RGB',(4*320,((len(keys)+3)//4)*290),'#888888');d=ImageDraw.Draw(board)
for i,k in enumerate(keys):
 im=L[k];a=np.array(im);sel=masks[k]>0;a[sel,:3]=[30,230,110];ov=Image.fromarray(a);box=im.getbbox();x=i%4*320;y=i//4*290;d.text((x+4,y+2),k+' : '+str(int(sel.sum()))+' px',font=font,fill='white');im=im.crop(box);ov=ov.crop(box);im.thumbnail((150,255));ov.thumbnail((150,255));board.paste(im,(x+5,y+22),im);board.paste(ov,(x+160,y+22),ov)
board.save(dst/'masques.png')
for p,h in verified.items():assert sha((root/p).read_bytes())==h
(dst/'audit.json').write_text(json.dumps({'source_commit':'ecf3211086392974b1ed693311fb6c52ed882229','status':'candidate_pending_artistic_review','counts':dict(counts),'layers':stats,'method':'manual conservative polygons intersected with chromatic skin heuristic and source alpha; exclude existing hair protection and beard metal; apply exact NAIN-06 skin transfer','caveats':['semantic segmentation provisional; uncertain regions untouched','legacy chromatic masks overlap some skin candidates; require independent revision and rerun NAIN-05 before combined coloration','NAIN-02H self-referential checksum excluded'],'assets_verified':len(L)},indent=2))
