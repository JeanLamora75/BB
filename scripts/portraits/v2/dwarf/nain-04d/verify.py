import sys, json, csv, collections
from pathlib import Path
root=Path(sys.argv[1]);out=Path(sys.argv[2]);prev=Path(sys.argv[3]);src=prev/'verify.py';sys.argv=[str(src),str(root),str(out)];ns={'__file__':str(src)};exec(compile(src.read_text().split('counts=collections.Counter();violations=')[0],str(src),'exec'),ns);globals().update(ns)
rules=json.loads((Path(__file__).parent/'rules.json').read_text());sel={tuple(k.split('/')):v for k,v in rules['overrides'].items()};old={(r['eyes'],r['nose'],r['mouth'],r['brows'],r['beard']):r['sha256_rgba'] for r in csv.DictReader((prev/'portraits.csv').open())};hp={h:np.asarray(Image.open(A/'masks/hair'/f'{h}-protection-candidate.png').convert('L')) for h,k in sel};ha={h:np.asarray(L[h].getchannel('A')) for h,k in sel};changes={};counts=collections.Counter();stats=collections.defaultdict(collections.Counter)
for (h,k),method in sel.items():
 for n in N:
  for b in B:
   ba=pa[k].copy();entry=patch[k,n,b]
   if entry:
    box,bl,*_=entry;x,y,X,Y=box;ba[y:Y,x:X]=np.asarray(bl.getchannel('A'))
   region=((ha[h]>0)&(ba>0)&(hp[h]==0)) if method=='B' else ((ha[h]>0)&(prot[k]>0)&(hp[h]==0))
   new=np.round(ha[h]*(1-.8*ba.astype(float)/255*region)).astype('uint8') if method=='B' else np.where(region,0,ha[h]).astype('uint8')
   diff=new!=ha[h];assert np.all(new<=ha[h]);assert not np.any(diff&(hp[h]>0));assert not np.any(diff&~region);assert not np.any((new>0)&(prot[k]>0));box=Image.fromarray(diff.astype('uint8')).getbbox();assert box;x,y,X,Y=box;hair=L[h].crop(box);hair.putalpha(Image.fromarray(new[y:Y,x:X]));assert np.array_equal(np.asarray(hair)[:,:,:3],np.asarray(L[h].crop(box))[:,:,:3]);changes[h,k,n,b]=(box,hair,diff[y:Y,x:X])
samples={};facecount=0
with (out/'portraits-cibles.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['eyes','nose','mouth','brows','hair','beard','method','changed_pixels','sha256_rgba_before','sha256_rgba_after'])
 for row in R['records']:
  e,n,b,z=row['ids'];face=base.copy()
  for q in R['orders'][e+'/'+n]:face.alpha_composite(L[e if q=='E' else n])
  face.alpha_composite(shift(L[b],R['mouth_offsets'][n+'/'+b]));face.alpha_composite(shift(L[z],R['brow_offsets'][e+'/'+z]));assert sha(face.tobytes())==row['after'];facecount+=1
  for k in sorted({p for h,p in sel}):
   portrait=Image.alpha_composite(face,L[k]);entry=patch[k,n,b]
   if entry:
    box,bl,cp,npiece,mm,nm=entry;after=Image.alpha_composite(face.crop(box),bl)
    if cp is not None:after.alpha_composite(cp)
    if npiece is not None:after.alpha_composite(npiece)
    portrait.paste(after,box[:2])
   assert sha(portrait.tobytes())==old[e,n,b,z,k];counts['bearded_reference_verified']+=1
   for (h,p),method in sel.items():
    if p!=k:continue
    box,hair,diff=changes[h,k,n,b];before=Image.alpha_composite(portrait,L[h]);after=before.copy();after.paste(Image.alpha_composite(portrait.crop(box),hair),box[:2]);a=np.asarray(before.crop(box));c=np.asarray(after.crop(box));delta=np.any(a!=c,axis=2);assert not np.any(delta&~diff);assert np.array_equal(a[:,:,3],c[:,:,3]);x,y,X,Y=box;assert not np.any(delta&(hp[h][y:Y,x:X]>0));counts['target_contexts']+=1;counts['changed_contexts']+=bool(delta.any());st=stats[h+'/'+k];st['contexts']+=1;st['changed_contexts']+=bool(delta.any());st['changed_pixels']+=int(delta.sum());w.writerow([e,n,b,z,h,k,method,int(delta.sum()),sha(before.tobytes()),sha(after.tobytes())]);
    if e=='E02' and z=='S01' and (n,b) in [('N01','B01'),('N11','B02'),('N12','B11')]:samples[h,k,n,b]=(before,after)
  if facecount%180==0:print(facecount,dict(counts),flush=True)
assert counts['target_contexts']==5400 and counts['bearded_reference_verified']==4320
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
for idx,group in enumerate([list(sel)[:3],list(sel)[3:]],1):
 board=Image.new('RGB',(3*448,45+len(group)*250),'#eeeeee');d=ImageDraw.Draw(board);d.text((12,10),'NAIN-04D | A / correction proposee | trois contextes faciaux',font=font,fill='black')
 for r,(h,k) in enumerate(group):
  for c,(n,b) in enumerate([('N01','B01'),('N11','B02'),('N12','B11')]):
   x=c*448;y=45+r*250;d.text((x+4,y),f'{h}/{k} {n}/{b} | A / {sel[h,k]}',font=font,fill='black')
   for q,im in enumerate(samples[h,k,n,b]):board.paste(im.resize((224,224),Image.Resampling.LANCZOS).convert('RGB'),(x+q*224,y+22))
 board.save(out/f'comparatifs-{idx}.png')
assert all(sha((root/p).read_bytes())==v for p,v in verified.items());(out/'audit.json').write_text(json.dumps({'status':'exploratory_pending_artistic_review','source_commit':'1cb457d022e52b747751e3e3ccd429075c706708','faces_verified':facecount,'counts':counts,'stats':stats,'unchanged_contexts_by_rule_identity':137160,'not_individually_rendered_unchanged_contexts':137160,'checksum_exceptions':exceptions,'violations':0},indent=2));print('DONE',dict(counts),dict(stats),flush=True)
