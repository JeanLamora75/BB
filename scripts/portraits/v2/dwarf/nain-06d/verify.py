import sys,json,csv,hashlib,itertools,collections
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
root,prev,lipdir,out=map(Path,sys.argv[1:5]);out.mkdir(parents=True,exist_ok=True)
saved=sys.argv[:];src=lipdir/'produce.py';sys.argv=[str(src),str(root),str(prev),str(out)];s={};exec(compile(src.read_text().split('refs={(r[\'color\']')[0],str(src),'exec'),s);sys.argv=saved
src=root/'scripts/portraits/v2/dwarf/nain-03d/verify.py';sys.argv=[str(src),str(root),str(out)];q={'__file__':str(src)};exec(compile(src.read_text().split('counts=collections.Counter();violations=')[0],str(src),'exec'),q);sys.argv=saved
R,L,patch,prot,pa,shift,verified=(q[k] for k in ('R','L','patch','prot','pa','shift','verified')); bases,new,face,C=(s[k] for k in ('bases','new','face','C'));sha=lambda b:hashlib.sha256(b).hexdigest();A=root/'assets/portraits/species/dwarf/male';D=root/'scripts/portraits/v2/dwarf'
hr=json.loads((D/'nain-04d/rules.json').read_text())['overrides'];assert len(hr)==5
H=sorted(i for i in L if i.startswith('H'));P=sorted(i for i in L if i.startswith('P'));hp={i:np.asarray(Image.open(A/'masks/hair'/f'{i}-protection-candidate.png').convert('L')) for i in H}
refs={(r['color'],r['eyes'],r['nose'],r['mouth'],r['brows']):r['after_sha256'] for r in csv.DictReader((lipdir/'portraits.csv').open())}
br={(r['eyes'],r['nose'],r['mouth'],r['brows'],r['beard']):r['sha256_rgba'] for r in csv.DictReader((D/'nain-03d/portraits.csv').open())};hh={(r['eyes'],r['nose'],r['mouth'],r['brows'],r['hair'],r['beard']):r['sha256_rgba_after'] for r in csv.DictReader((D/'nain-04d/portraits-cibles.csv').open())}
# Four face contexts, including every mouth rule family across selected combinations. All 132 pairs per skin in each context.
contexts=[('E02','N01','B01','S01'),('E05','N11','B02','S02'),('E07','N12','B11','S03'),('E10','N04','B06','S09')]
# Skin patch RGB must use the current skin's mouth/nose, with historical alpha unchanged.
def compose(f,c,ids,h,k):
 e,n,b,z=ids;ba=pa[k].copy();portrait=Image.alpha_composite(f,L[k]);entry=patch[k,n,b]
 if entry:
  box,bl,cp,npiece,*_=entry;x,y,X,Y=box;ba[y:Y,x:X]=np.asarray(bl.getchannel('A'));after=Image.alpha_composite(f.crop(box),bl)
  if cp is not None:
   v=shift(new[c][b],R['mouth_offsets'][n+'/'+b]).crop(box);v.putalpha(cp.getchannel('A'));after.alpha_composite(v)
  if npiece is not None:
   v=new[c][n].crop(box);v.putalpha(npiece.getchannel('A'));after.alpha_composite(v)
  portrait.paste(after,box[:2])
 if c=='C00':assert sha(portrait.tobytes())==br[(*ids,k)]
 hair=L[h].copy();ha=np.asarray(hair.getchannel('A'));method=hr.get(h+'/'+k,'A')
 if method!='A':
  region=((ha>0)&(ba>0)&(hp[h]==0)) if method=='B' else ((ha>0)&(prot[k]>0)&(hp[h]==0));alpha=np.round(ha*(1-.8*ba.astype(float)/255*region)).astype('uint8') if method=='B' else np.where(region,0,ha).astype('uint8');hair.putalpha(Image.fromarray(alpha));assert np.array_equal(alpha[hp[h]>0],ha[hp[h]>0]);assert np.array_equal(np.asarray(hair)[:,:,:3],np.asarray(L[h])[:,:,:3])
 result=Image.alpha_composite(portrait,hair)
 if c=='C00' and method!='A':assert sha(result.tobytes())==hh[(*ids,h,k)]
 return result
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16);samples={};count=0
with (out/'portraits.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['color','eyes','nose','mouth','brows','hair','beard','rgba_sha256']);
 for ids in contexts:
  fs={c:face(bases[c],new[c],{'ids':ids}) for c in C}
  for c,v in fs.items():assert sha(v.tobytes())==refs[(c,*ids)]
  for h,k in itertools.product(H,P):
   orig=None
   for c in C:
    im=compose(fs[c],c,ids,h,k);a=np.asarray(im)
    if c=='C00':orig=a.copy()
    else:assert np.array_equal(a[:,:,3],orig[:,:,3]);
    w.writerow([c,*ids,h,k,sha(im.tobytes())]);count+=1
    if ids==contexts[0] and (h,k) in [('H05','P03'),('H05','P05'),('H05','P09'),('H06','P10'),('H11','P10'),('H01','P01'),('H04','P06'),('H12','P11'),('H02','P02'),('H07','P04'),('H08','P07'),('H09','P08')]:samples.setdefault((h,k),[]).append(im)
for page in range(3):
 board=Image.new('RGB',(6*256,44+4*280),'#ece9e6');d=ImageDraw.Draw(board)
 for j,c in enumerate(C):d.text((j*256+8,12),c,font=font,fill='black')
 for r,((h,k),ims) in enumerate(list(samples.items())[page*4:page*4+4]):
  y=44+r*280;d.text((8,y),h+'/'+k,font=font,fill='black')
  for j,im in enumerate(ims):board.paste(im.convert('RGB').resize((256,256),Image.Resampling.LANCZOS),(j*256,y+22))
 board.save(out/f'planche-{page+1}.png')
for p,h in verified.items():assert sha((root/p).read_bytes())==h
(out/'audit.json').write_text(json.dumps({'contexts':[list(x) for x in contexts],'portraits':count,'pairs':132,'skins':6,'face_hashes_verified':24,'C00_beard_checks':528,'C00_target_hair_checks':20,'source_commit':'ecf3211086392974b1ed693311fb6c52ed882229','scope':'targeted exploratory, original hair colors, no exhaustive visual validation','checksum_exceptions':q['exceptions']},indent=2));print(count,flush=True)
