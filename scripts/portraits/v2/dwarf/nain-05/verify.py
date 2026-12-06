"""NAIN-05 exploratory contextual matrix, using unchanged V2 tint functions."""
import sys,json,csv,hashlib,collections
from pathlib import Path
import numpy as np
from PIL import Image,ImageChops,ImageDraw,ImageFont
root=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
sys.path.insert(0,str(root))
from scripts.portraits.v2.palette import recolor
from scripts.portraits.v2.lab_chromatic import tint
DROOT=root/'scripts/portraits/v2/dwarf';A=root/'assets/portraits/species/dwarf/male'
sha=lambda b:hashlib.sha256(b).hexdigest()
expected=dict(zip(['assets/portraits/palettes/hair.json','assets/portraits/palettes/iris.json','scripts/portraits/v2/palette.py','scripts/portraits/v2/lab_chromatic.py','scripts/portraits/v2/dwarf/nain-02/SHA256SUMS.txt','scripts/portraits/v2/dwarf/nain-02h/SHA256SUMS.txt','scripts/portraits/v2/dwarf/nain-03d/SHA256SUMS.txt','scripts/portraits/v2/dwarf/nain-04d/SHA256SUMS.txt','scripts/portraits/v2/dwarf/face-v1/face-v1.json','scripts/portraits/v2/dwarf/pilosite-v1/inventory.json'],['9c28469a01db0c7faf5b7886322f82be86b99870','d31c7f6035e5faa51b6fec11f45cbaf00b78afe1','bdd9b8fd52a92631ecbb391569557039ad20f3af','e39d00b9b84c79c7c8ef99bef05537c850eaa347','e502c117192a9217789a1337742297862e287402','a842c3803a92336f2297f50237e59efee8402c28','752772abe65aa7b3ebb3d294a6065a73231f3331','878647898930cf991c3f3f72964ef61afced60b6','b6a8d3274a0e39033ffaf9557760a49f32ba1c2d','4d34bedc2d7f78c5ed7f8f9cf5186ca76cf7b031']))
for p,h in expected.items():
 b=(root/p).read_bytes();assert hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()==h,p
for lot in ('nain-03d','nain-04d'):
 for line in (DROOT/lot/'SHA256SUMS.txt').read_text().splitlines():
  h,p=line.split('  ',1);assert sha((root/p).read_bytes())==h,p
# Reuse historical preflight and exact C/D/N patch calculations, not a new approximation.
src=DROOT/'nain-03d/verify.py';saved=sys.argv[:];sys.argv=[str(src),str(root),str(out)];ns={'__file__':str(src)};exec(compile(src.read_text().split('counts=collections.Counter();violations=')[0],str(src),'exec'),ns);sys.argv=saved
R,L,base,patch,prot,pa,shift,verified,exceptions=(ns[k] for k in ('R','L','base','patch','prot','pa','shift','verified','exceptions'))
hr=json.loads((DROOT/'nain-04d/rules.json').read_text())['overrides'];assert len(hr)==5
ref_faces={tuple(r['ids']):r['after'] for r in R['records']}
ref_beards={(r['eyes'],r['nose'],r['mouth'],r['brows'],r['beard']):r['sha256_rgba'] for r in csv.DictReader((DROOT/'nain-03d/portraits.csv').open())}
ref_hairs={(r['eyes'],r['nose'],r['mouth'],r['brows'],r['hair'],r['beard']):r['sha256_rgba_after'] for r in csv.DictReader((DROOT/'nain-04d/portraits-cibles.csv').open())}
loadmask=lambda g,i,s:Image.open(A/'masks'/g/f'{i}-{s}.png').convert('L')
hp={i:np.asarray(loadmask('hair',i,'protection-candidate')) for i in L if i.startswith('H')}

def compose(ids,target=None,tinted=None,verify=False):
 e,n,b,z,h,k=ids
 get=lambda i:tinted if i==target else L[i]
 face=base.copy()
 for q in R['orders'][e+'/'+n]:face.alpha_composite(get(e if q=='E' else n))
 face.alpha_composite(shift(get(b),R['mouth_offsets'][n+'/'+b]));face.alpha_composite(shift(get(z),R['brow_offsets'][e+'/'+z]))
 if verify:assert sha(face.tobytes())==ref_faces[e,n,b,z]
 portrait=Image.alpha_composite(face,get(k));ba=pa[k].copy();entry=patch[k,n,b]
 if entry:
  box,bl,cp,npiece,*_=entry;x,y,X,Y=box;ba[y:Y,x:X]=np.asarray(bl.getchannel('A'))
  if target==k:
   bl=get(k).crop(box);bl.putalpha(Image.fromarray(ba[y:Y,x:X]))
  after=Image.alpha_composite(face.crop(box),bl)
  if cp is not None:after.alpha_composite(cp)
  if npiece is not None:after.alpha_composite(npiece)
  portrait.paste(after,box[:2])
 if verify:assert sha(portrait.tobytes())==ref_beards[e,n,b,z,k]
 hair=get(h).copy();ha=np.asarray(hair.getchannel('A'));method=hr.get(h+'/'+k,'A')
 if method!='A':
  region=((ha>0)&(ba>0)&(hp[h]==0)) if method=='B' else ((ha>0)&(prot[k]>0)&(hp[h]==0))
  new=np.round(ha*(1-.8*ba.astype(float)/255*region)).astype('uint8') if method=='B' else np.where(region,0,ha).astype('uint8')
  hair.putalpha(Image.fromarray(new))
 result=Image.alpha_composite(portrait,hair)
 if verify and method!='A':assert sha(result.tobytes())==ref_hairs[e,n,b,z,h,k]
 return result

def rgb(x):return list(bytes.fromhex(x[1:]))
pal={g:json.loads((root/f'assets/portraits/palettes/{g}.json').read_text())[g+'Palettes'] for g in ('iris','hair')}
rows=[];issues=[];samples={};mstats={};baseline_count=0;hair_rule_baselines=[]
for g,prefix in [('eyes','E'),('eyebrows','S'),('hair','H'),('facial-hair','P')]:
 for i in sorted(k for k in L if k.startswith(prefix)):
  ids=['E02','N11','B02','S01','H05','P03'];ids[{'E':0,'S':3,'H':4,'P':5}[prefix]]=i
  if i in ('H06','H11'):ids[5]='P10'
  if i=='P10':ids[4]='H11'
  ids=tuple(ids);original=compose(ids,verify=True);baseline_count+=1
  if ids[4]+'/'+ids[5] in hr:hair_rule_baselines.append(ids[4]+'/'+ids[5])
  im=L[i];a=np.asarray(im);alpha=im.getchannel('A');protect=Image.new('L',im.size)
  suf={'E':'iris-candidate','S':'recolor-candidate','H':'recolor-nain02h' if i=='H04' else 'recolor-candidate','P':'recolor-nain02f'}[prefix];m=loadmask(g,i,suf)
  if prefix=='H':protect=loadmask(g,i,'protection-candidate')
  if prefix=='P':protect=loadmask(g,i,'protection-nain02f');assert not ImageChops.subtract(loadmask(g,i,'metal-nain02f'),protect).getbbox()
  extra=int(np.count_nonzero(np.asarray(m)>np.asarray(alpha)));overlap=int(np.count_nonzero((np.asarray(m)>0)&(np.asarray(protect)>0)))
  mstats[i]={'mask_exceeds_alpha_pixels':extra,'protection_overlap_pixels':overlap}
  # Do not silently repair mask: report contract rejection for iris; use existing official hair support clipping.
  m=ImageChops.multiply(m,ImageChops.invert(protect.point([0]+[255]*255)))
  support=(np.asarray(m)>0)&(a[:,:,3]>0);allowed=Image.fromarray(support.astype('uint8')*255)
  if prefix=='S':allowed=shift(allowed,R['brow_offsets'][ids[0]+'/'+i])
  allowed=np.asarray(allowed)>0;unique=set();samples[i]=[original]
  for p in pal['iris' if prefix=='E' else 'hair']:
   try:
    c=p['colors'];t=recolor(im,{'iris':m},{'iris':rgb(c['iris-base'])},{'iris'}) if prefix=='E' else tint(im,m,[rgb(c['hair-'+x]) for x in ('shadow','base','highlight')])
    arr=np.asarray(t);delta=np.any(a!=arr,axis=2);assert np.array_equal(a[:,:,3],arr[:,:,3]);assert not np.any(delta&~support);assert not np.any(delta&(np.asarray(protect)>0))
    result=compose(ids,i,t);d=np.any(np.asarray(result)!=np.asarray(original),axis=2);assert not np.any(d&~allowed);assert np.array_equal(np.asarray(result)[:,:,3],np.asarray(original)[:,:,3]);digest=sha(result.tobytes());unique.add(digest);visible=int(d.sum());status='ok' if visible else 'no_visible_change';samples[i].append(result)
    rows.append([g,i,p['id'],*ids,status,int(delta.sum()),visible,digest]);
    if not visible:issues.append([i,p['id'],status])
   except (ValueError,AssertionError) as err:
    issues.append([i,p['id'],type(err).__name__+': '+str(err)]);rows.append([g,i,p['id'],*ids,'blocked',0,0,'']);samples[i].append(None)
  mstats[i]['distinct_context_renders']=len(unique)
  print(i,len(unique),mstats[i],flush=True)
assert len(rows)==388
for p,h in verified.items():assert sha((root/p).read_bytes())==h
with (out/'essais.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['family','asset','palette','eyes','nose','mouth','brows','hair','beard','status','layer_changed_pixels','portrait_changed_pixels','sha256_rgba']);w.writerows(rows)
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
# full portraits, every variant, 160px thumbnails (native detail boards for eyes / eyebrows)
for prefix in 'ESHP':
 ids=[i for i in samples if i.startswith(prefix)];pp=pal['iris' if prefix=='E' else 'hair'];cols=len(pp)+1
 for ix in range(0,len(ids),4):
  group=ids[ix:ix+4];size=152;rh=177;board=Image.new('RGB',(cols*size,42+rh*len(group)), '#ece9e6');draw=ImageDraw.Draw(board)
  for j,label in enumerate(['Original']+[p['id'] for p in pp]):draw.text((j*size+4,10),label,font=font,fill='black')
  for r,i in enumerate(group):
   y=42+r*rh;draw.text((4,y),i,font=font,fill='black')
   for j,img in enumerate(samples[i]):
    if img is not None:board.paste(img.convert('RGB').resize((size,size),Image.Resampling.LANCZOS),(j*size,y+20))
    else:draw.text((j*size+8,y+65),'BLOQUE',font=font,fill='red')
  board.save(out/f'{prefix}-portraits-{ix//4+1}.png')
  if prefix in 'ES':
   box=(150,177,362,243);w=212;hh=88;detail=Image.new('RGB',(cols*w,35+hh*len(group)),'#ece9e6');dd=ImageDraw.Draw(detail)
   for j,label in enumerate(['Original']+[p['id'] for p in pp]):dd.text((j*w+4,8),label,font=font,fill='black')
   for r,i in enumerate(group):
    y=35+r*hh;dd.text((4,y),i,font=font,fill='black')
    for j,img in enumerate(samples[i]):
     if img is not None:detail.paste(img.convert('RGB').crop(box),(j*w,y+20))
   detail.save(out/f'{prefix}-details-{ix//4+1}.png')
audit={'source_commit':'ecf3211086392974b1ed693311fb6c52ed882229','status':'exploratory_pending_artistic_review','attempts':len(rows),'statuses':dict(collections.Counter(r[9] for r in rows)),'baseline_count':baseline_count,'hair_rule_baselines':sorted(set(hair_rule_baselines)),'source_git_blobs_verified':expected,'verified_source_count':len(verified),'checksum_exceptions':exceptions,'mask_stats':mstats,'issues':issues,'pillow_version':Image.__version__ if hasattr(Image,'__version__') else __import__('PIL').__version__}
(out/'audit.json').write_text(json.dumps(audit,indent=2,ensure_ascii=False)+'\n');print(json.dumps({k:audit[k] for k in ['attempts','statuses','baseline_count','hair_rule_baselines','issues']},ensure_ascii=False))
