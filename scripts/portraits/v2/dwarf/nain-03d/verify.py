import json,hashlib,sys,csv,collections
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
root=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True,parents=True);src=Path(__file__).parent
R=json.loads((root/'scripts/portraits/v2/dwarf/face-v1/face-v1.json').read_text());D=json.loads((root/'scripts/portraits/v2/dwarf/pilosite-v1/inventory.json').read_text());A=root/'assets/portraits/species/dwarf/male';sha=lambda b:hashlib.sha256(b).hexdigest()
verified={};exceptions=[]
for lot in ('nain-02','nain-02h'):
 for line in (root/f'scripts/portraits/v2/dwarf/{lot}/SHA256SUMS.txt').read_text().splitlines():
  h,p=line.split('  ',1)
  if p==f'scripts/portraits/v2/dwarf/{lot}/SHA256SUMS.txt':exceptions.append(p);continue
  assert sha((root/p).read_bytes())==h,p;verified[p]=h
def load(p,h):
 b=(root/p).read_bytes();assert sha(b)==h,p;verified[p]=h;return Image.open(root/p).convert('RGBA')
base=load(R['canvas'],R['canvas_sha256']);orig=load(R['original'],R['original_sha256']);assert orig.resize((512,512),Image.Resampling.LANCZOS).tobytes()==base.tobytes()
L={k:load(v['layer'],v['sha256']) for k,v in {**R['assets'],**D['assets']}.items()};assert len(L)==46
P=sorted(k for k in L if k.startswith('P'));B=sorted(k for k in L if k.startswith('B'));N=sorted(k for k in L if k.startswith('N'))
ms=json.loads((src/'mouth-selection-source.json').read_text());ns=json.loads((src/'nose-selection-source.json').read_text());assert ms['source_commit']==ns['source_commit']=='ae40223fb957160e14e7b44a3d27ada592b00509'
mr={(r['beard'],r['mouth']):'D' if r['beard'] in {'P03','P05','P08'} else r['method'] for r in ms['rules']};nr={tuple(k.split('/')):v['method'] for k,v in ns['rules'].items()};assert collections.Counter(mr.values())=={'A':36,'C':12,'D':18};assert collections.Counter(nr.values())=={'reference':45,'N':21}
def shift(im,dy):
 r=Image.new(im.mode,im.size);r.paste(im,(0,dy));return r
M={b:Image.open(A/'masks/mouths'/f'{b}-essential-nain02h.png').convert('L') for b in B};prot={k:np.asarray(Image.open(A/'masks/facial-hair'/f'{k}-protection-nain02f.png').convert('L')) for k in P};pa={k:np.asarray(L[k].getchannel('A')) for k in P}
for b in B: assert not np.any((np.asarray(M[b])>0)&(np.asarray(L[b].getchannel('A'))!=255))
patch={}
# Exact C/D/N formulas, independently checked against local masks before application.
for k in P:
 for n in N:
  na=np.asarray(L[n].getchannel('A'))
  for b in B:
   dy=R['mouth_offsets'][n+'/'+b];mouth=shift(L[b],dy);m=shift(M[b],dy);v=np.asarray(m,dtype=np.float32)/255;beard=L[k];cp=None;piece=None;mm=np.zeros((512,512),bool);nm=np.zeros((512,512),bool)
   if mr[k,b]=='C':
    feather=np.minimum(v,np.asarray(m.filter(ImageFilter.GaussianBlur(1)),dtype=np.float32)/255);aa=pa[k].astype(np.float32)/255;w=np.clip((1-aa)/.75,0,1);w=w*w*(3-2*w);cm=np.round(255*.75*feather*w*(aa>0)).astype(np.uint8);cp=mouth.copy();cp.putalpha(Image.fromarray(cm));mm=cm>0;assert not np.any(mm&((v==0)|(pa[k]==255)))
   elif mr[k,b]=='D':
    soft=np.minimum(v,np.asarray(m.filter(ImageFilter.GaussianBlur(1.7)),dtype=np.float32)/255);w=np.clip(soft*1.35,0,1)*(prot[k]==0);new=np.round(pa[k]*(1-w)).astype('uint8');mm=new!=pa[k];assert not np.any(mm&((v==0)|(prot[k]>0)));assert np.all(new<=pa[k]);beard=beard.copy();beard.putalpha(Image.fromarray(new));assert np.array_equal(np.asarray(beard)[:,:,:3],np.asarray(L[k])[:,:,:3])
   if nr[k,n]=='N':
    eligible=(na==255)&(pa[k]>0)&(prot[k]==0)&(np.asarray(mouth.getchannel('A'))==0);mask=Image.fromarray(eligible.astype('uint8')*255);weight=np.minimum(np.asarray(mask),np.asarray(mask.filter(ImageFilter.GaussianBlur(1))));piece=L[n].copy();piece.putalpha(Image.fromarray(weight));nm=weight>0;assert not np.any(nm&~eligible)
   assert not np.any(mm&nm),'mouth/nose support overlap'
   box=Image.fromarray((mm|nm).astype('uint8')).getbbox()
   if box:
    x0,y0,x1,y1=box;patch[k,n,b]=(box,beard.crop(box),cp.crop(box) if cp is not None else None,piece.crop(box) if piece is not None else None,mm[y0:y1,x0:x1],nm[y0:y1,x0:x1])
   else:patch[k,n,b]=None
counts=collections.Counter();violations=collections.Counter();samples={};stats={};facecount=0
with (out/'portraits.csv').open('w',newline='') as f:
 writer=csv.writer(f);writer.writerow(['eyes','nose','mouth','brows','beard','mouth_method','nose_method','mouth_changed_pixels','nose_changed_pixels','protected_changed_pixels','sha256_rgba'])
 for row in R['records']:
  e,n,b,z=row['ids'];face=base.copy()
  for q in R['orders'][e+'/'+n]:face.alpha_composite(L[e if q=='E' else n])
  face.alpha_composite(shift(L[b],R['mouth_offsets'][n+'/'+b]));face.alpha_composite(shift(L[z],R['brow_offsets'][e+'/'+z]));assert sha(face.tobytes())==row['after'];facecount+=1
  for k in P:
   before=Image.alpha_composite(face,L[k]);final=before.copy();md=nd=pd=0;entry=patch[k,n,b]
   if entry:
    box,bl,cp,npiece,mm,nm=entry;x=np.asarray(before.crop(box));after=Image.alpha_composite(face.crop(box),bl)
    if cp is not None:after.alpha_composite(cp)
    y=np.asarray(after);delta=np.any(x!=y,axis=2);assert not np.any(delta&~mm);assert np.array_equal(x[:,:,3],y[:,:,3]);md=int(delta.sum())
    if npiece is not None:after=Image.alpha_composite(after,npiece)
    t=np.asarray(after);deltaN=np.any(y!=t,axis=2);assert not np.any(deltaN&~nm);assert np.array_equal(y[:,:,3],t[:,:,3]);assert np.array_equal(y[mm],t[mm]);nd=int(deltaN.sum());pr=prot[k][box[1]:box[3],box[0]:box[2]];pd=int(np.count_nonzero(np.any(x!=t,axis=2)&(pr>0)))
    if pd:violations['protected_changed_contexts']+=1;violations['protected_changed_pixels']+=pd
    final.paste(after,box[:2]) # Outside box the exact original assembly remains unchanged.
   counts['total']+=1;counts['mouth_'+mr[k,b]]+=1;counts['nose_'+nr[k,n]]+=1;counts['mouth_changed']+=bool(md);counts['nose_changed']+=bool(nd);counts['both_rules']+=mr[k,b]!='A' and nr[k,n]=='N';counts['both_changed']+=bool(md and nd)
   key=k+'/'+n+'/'+b;rec=stats.setdefault(key,{'contexts':0,'mouth_changed':0,'nose_changed':0,'protected_changed':0});rec['contexts']+=1;rec['mouth_changed']+=bool(md);rec['nose_changed']+=bool(nd);rec['protected_changed']+=pd
   writer.writerow([e,n,b,z,k,mr[k,b],nr[k,n],md,nd,pd,sha(final.tobytes())])
   if e=='E02' and z=='S01' and (b,n) in [('B01','N01'),('B02','N11'),('B11','N12')]:samples[k,b,n]=(before.copy(),final.copy())
  if facecount%180==0:print('faces',facecount,'portraits',counts['total'],flush=True)
assert facecount==1080 and counts['total']==11880
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
for i,ks in enumerate([P[:4],P[4:8],P[8:]]):
 board=Image.new('RGB',(3*448,52+len(ks)*250),'#eeeeee');d=ImageDraw.Draw(board);d.text((12,10),'NAIN-03D | A / adaptations C-D-N retenues | E02 S01 | trois contextes',font=font,fill='black')
 for r,k in enumerate(ks):
  for c,(b,n) in enumerate([('B01','N01'),('B02','N11'),('B11','N12')]):
   x=c*448;y=52+r*250;d.text((x+4,y),f'{k} {b} {n} | A / {mr[k,b]} + {nr[k,n]}',font=font,fill='black')
   for q,im in enumerate(samples[k,b,n]):board.paste(im.resize((224,224),Image.Resampling.LANCZOS).convert('RGB'),(x+q*224,y+22))
 board.save(out/f'comparatifs-{i+1}.png')
(out/'audit.json').write_text(json.dumps({'status':'exploratory_checks_passed' if not violations else 'exploratory_checks_with_reservations','source_commit':ms['source_commit'],'faces_verified':facecount,'original_layers_verified':46,'verified_file_count':len(verified),'checksum_exceptions':exceptions,'counts':counts,'violations':violations,'contexts_by_triple':stats},indent=2))
(out/'rules.json').write_text(json.dumps({'status':'artistically_approved_individual_rules_not_official_v2','mouth':{k+'/'+b:v for (k,b),v in mr.items()},'nose':{k+'/'+n:v for (k,n),v in nr.items()}},indent=2))
assert all(sha((root/p).read_bytes())==h for p,h in verified.items())
print(dict(counts),dict(violations),flush=True)
