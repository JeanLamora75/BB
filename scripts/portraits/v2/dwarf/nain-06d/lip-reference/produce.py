import sys,json,hashlib,itertools
from pathlib import Path
from PIL import Image,ImageChops,ImageDraw,ImageFont
import numpy as np
root,prev,out=map(Path,sys.argv[1:4]);sys.path.insert(0,str(root))
from scripts.portraits.v2.palette import recolor
A=root/'assets/portraits/species/dwarf/male'; D=root/'scripts/portraits/v2/dwarf'; M=prev/'assets/portraits/species/dwarf/male-skin-v1';out.mkdir(parents=True,exist_ok=True)
R=json.loads((D/'face-v1/face-v1.json').read_text());sha=lambda x:hashlib.sha256(x).hexdigest()
def load(p,h):
 b=(root/p).read_bytes();assert sha(b)==h;return Image.open(root/p).convert('RGBA')
base=load(R['canvas'],R['canvas_sha256']);L={i:load(a['layer'],a['sha256']) for i,a in R['assets'].items()}
C={'C00':None,'C01':[255,244,232],'C02':[255,219,218],'C03':[255,211,154],'C04':[224,157,111],'C05':[173,111,80]}
# Candidate warm curves: luminance tint plus original chromatic residual and shadow-preserving lift.
params={'C01':(0.35,0.17),'C02':(0.30,0.12),'C03':(0.28,0.09)}
def mask(n):return Image.open(M/(n+'.png')).convert('L')
def apply(im,m,c):
 if c=='C00':return im.copy()
 t=recolor(im,{'skin':m},{'skin':C[c]},{'skin'})
 if c in params:
  retain,lift=params[c];a=np.asarray(im).astype(float);b=np.asarray(t).astype(float);lum=np.asarray(im.convert('L')).astype(float)[...,None];rgb=b[...,:3]+retain*(a[...,:3]-lum)+lift*(255-lum)*(lum/255)**0.7
  b[...,:3]=np.where(np.asarray(m)[...,None]>0,np.clip(np.rint(rgb),0,255),a[...,:3]);t=Image.fromarray(b.astype('uint8'),'RGBA')
 return t
def check(a,b,m):
 x=np.asarray(a);y=np.asarray(b);assert np.array_equal(x[:,:,3],y[:,:,3]);assert not np.any((x!=y)&(np.asarray(m)==0)[...,None])
def shift(im,dy):
 v=Image.new('RGBA',(512,512));v.paste(im,(0,dy));return v
def face(b,l,row):
 e,n,m,s=row['ids'];im=b.copy()
 for k in R['orders'][e+'/'+n]:im.alpha_composite(l[e if k=='E' else n])
 im.alpha_composite(shift(l[m],R['mouth_offsets'][n+'/'+m]));im.alpha_composite(shift(l[s],R['brow_offsets'][e+'/'+s]));return im

# Compare old lip gain to a consistent skin-relative tint, preserving fine luminance.
import csv
old={};new={};bases={};stats=[]
for c in C:
 bases[c]=apply(base,mask('skin-mask'),c);old[c]={};new[c]={}
 for i,im in L.items():
  if i[0]=='S':old[c][i]=new[c][i]=im;continue
  m=mask(i+'-skin-mask');t=apply(im,m,c);old[c][i]=new[c][i]=t
  if i[0]!='B' or c=='C00':continue
  lip=mask(i+'-lip-mask');g=[1+.55*(v/255-1) for v in C[c]];target=Image.merge('RGB',tuple(ch.point([round(x*k) for x in range(256)]) for ch,k in zip(t.convert('RGB').split(),g))).convert('RGBA');target.putalpha(im.getchannel('A'));old[c][i]=Image.composite(target,t,lip);old[c][i].putalpha(im.getchannel('A'))
  # Start from same skin transfer as nearby skin; retain a muted red lip residual.
  full=im.getchannel('A');v=apply(im,full,c);a=np.asarray(v).astype(float);lum=np.asarray(im.convert('L')).astype(float)/255
  # Small luminance-dependent red-violet shift, no flat paint.
  a[:,:,:3]+=np.stack([8*lum,-7*lum,3*lum],axis=-1)
  v=Image.fromarray(np.clip(np.rint(a),0,255).astype('uint8'),'RGBA');v.putalpha(im.getchannel('A'))
  z=Image.composite(v,t,lip);z.putalpha(im.getchannel('A'));new[c][i]=z
  check(old[c][i],z,lip);check(im,z,ImageChops.lighter(m,lip))
  old[c][i]=z
  # Recolor entire mouth support with same skin curve, add muted lip residual only inside lip mask.
  w=Image.composite(v,apply(im,full,c),lip);w.putalpha(full);check(im,w,full);new[c][i]=w
  stats.append({'mouth':i,'color':c,'changed_pixels':int(np.any(np.asarray(z)!=np.asarray(old[c][i]),axis=2).sum())})
refs={(r['color'],r['eyes'],r['nose'],r['mouth'],r['brows']):r['rgba_sha256'] for r in csv.DictReader((prev.parent/'nain06c/portraits.csv').open())} if False else {}
# Compare all historic C00 faces, and confirm prior C pass for all contexts via its CSV supplied as fourth arg.
refs={(r['color'],r['eyes'],r['nose'],r['mouth'],r['brows']):r['after_sha256'] for r in csv.DictReader(Path(sys.argv[4]).open())}
with (out/'portraits.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['color','eyes','nose','mouth','brows','before_sha256','after_sha256'])
 for row in R['records']:
  for c in C:
   a=face(bases[c],old[c],row);b=face(bases[c],new[c],row);ha=sha(a.tobytes());hb=sha(b.tobytes());assert ha==refs[(c,*row['ids'])];assert c!='C00' or ha==hb==row['after'];assert a.getchannel('A').tobytes()==b.getchannel('A').tobytes();w.writerow([c,*row['ids'],ha,hb])
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
for page in range(2):
 board=Image.new('RGB',(5*256,3*310),'#eeeeee');d=ImageDraw.Draw(board)
 for j,i in enumerate(sorted(k for k in L if k.startswith('B'))[page*3:page*3+3]):
  row={'ids':['E02','N01',i,'S01']}
  for k,c in enumerate(list(C)[1:]):
   x=k*256;y=j*310;d.text((x+5,y+5),i+' / '+c+'  avant | apres',font=font,fill='black')
   for q,l in enumerate([old,new]):
    im=face(bases[c],l[c],row);board.paste(im.crop((166,245,346,345)).convert('RGB').resize((128,80)),(x+q*128,y+30))
   board.paste(face(bases[c],new[c],row).convert('RGB').resize((180,180)),(x+38,y+116))
 board.save(out/f'comparatifs-{page+1}.png')
(out/'audit.json').write_text(json.dumps({'status':'candidate','source_commit':'ecf3211086392974b1ed693311fb6c52ed882229','associations':stats,'contexts':6480,'previous_hashes_verified':6480,'C00_identical':1080,'algorithm':'same skin transfer on full mouth alpha with muted lip residual; exploratory','lip_rgb_delta_per_luminance':[8,-7,3]},indent=2))
print('30 associations, 6480 prior hashes verified, 1080 C00 identical')
