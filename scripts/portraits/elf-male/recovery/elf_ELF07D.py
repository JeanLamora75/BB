from pathlib import Path
# Reuse only definitions of previous audited local composition script.
r=Path('/mnt/data'); exec((r/'elf_ELF07.py').read_text().split('rows=[]; adapted={}')[0]); out=r/'elf_ELF07D';out.mkdir(exist_ok=True)
from PIL import ImageChops
maskpaths=list((r/'elf_ELF02_refined/masks').glob('*.png')); tracked.update({str(p):sha(p) for p in maskpaths})
rows=[]; panels=[]; policies={}; nosepan=[]
for e in E:
 ea=alpha(ims[e]); iris=np.asarray(Image.open(r/'elf_ELF02_refined/masks'/f'{e}_iris.png')); protected=(ea==255)|(iris>0)
 for s in S:
  old,_,_=adapt(e,s); aa=alpha(old); initial=int(np.count_nonzero((aa>0)&protected)); new=Image.new('RGBA',(512,512)); shifts=[]
  for side in [0,1]:
   half=old.copy(); half.paste((0,0,0,0),(256 if side==0 else 0,0,512 if side==0 else 256,512)); opts=[]
   for dy in range(0,-6,-1):
    h=ImageChops.offset(half,0,dy); ha=alpha(h); count=int(np.count_nonzero((ha>0)&protected)); opts.append((count,abs(dy),dy,h))
   _,_,dy,h=min(opts,key=lambda x:x[:2]); shifts.append(dy);new=Image.alpha_composite(new,h)
  final=int(np.count_nonzero((alpha(new)>0)&protected)); rows.append([e,s,initial,final,*shifts,overlap(aa,ea),overlap(alpha(new),ea)]); policies[e+'_'+s]={'dy_image_left':shifts[0],'dy_image_right':shifts[1],'status':'review' if final else 'protected_pixels_clear'}
  if initial: panels.extend([(e+' '+s+' avant',compose(ims[e],old)),(e+' '+s+' apres',compose(ims[e],new))])
for e in E:
 ea=alpha(ims[e]); iris=np.asarray(Image.open(r/'elf_ELF02_refined/masks'/f'{e}_iris.png')); protected=(ea==255)|(iris>0)
 for n in N:
  na=alpha(ims[n]); old=compose(ims[e],ims[n]); eye_ref=compose(ims[e]); hit=int(np.count_nonzero(np.any(np.asarray(old)!=np.asarray(eye_ref),axis=2)&protected)); new=compose(ims[n],ims[e]) if hit else old; rem=int(np.count_nonzero(np.any(np.asarray(new)!=np.asarray(eye_ref),axis=2)&protected)); lost=int(np.count_nonzero((ea>0)&(na==255))) if hit else 0
  policies[e+'_'+n]={'order':'N,E' if hit else 'E,N','protected_eye_changed_before':hit,'protected_eye_changed_after':rem,'opaque_nose_pixels_under_eye_support':lost}
  if hit: nosepan.extend([(e+' '+n+' avant',old),(e+' '+n+' apres',new)])
with (out/'sourcils.csv').open('w') as f:w=csv.writer(f);w.writerow(['eye','brow','protected_before','protected_after','dy_left','dy_right','overlap128_before','overlap128_after']);w.writerows(rows)
if panels:board(panels,8,'sourcils_avant_apres.png')
if nosepan:board(nosepan,8,'nez_avant_apres.png')
assert tracked=={p:sha(Path(p)) for p in tracked}
(out/'policies.json').write_text(json.dumps(policies,indent=2)); ns=[v for k,v in policies.items() if '_N' in k]; audit={'brow_pairs':len(rows),'brow_protected_before':sum(x[2]>0 for x in rows),'brow_protected_after':sum(x[3]>0 for x in rows),'brow_shifted':sum(bool(x[4] or x[5]) for x in rows),'brow_overlap_before':sum(x[6]>0 for x in rows),'brow_overlap_after':sum(x[7]>0 for x in rows),'nose_pairs':len(ns),'nose_protected_before':sum(v['protected_eye_changed_before']>0 for v in ns),'nose_protected_after':sum(v['protected_eye_changed_after']>0 for v in ns),'nose_opaque_overlap_after_reorder':sum(v['opaque_nose_pixels_under_eye_support']>0 for v in ns),'unchanged_files':len(tracked),'limitations':'Opaque eye alpha and iris are proxy, no semantic eyelid or nose mask. Translations and order candidates need visual validation. No official engine.'};(out/'audit.json').write_text(json.dumps(audit,indent=2));print(audit)
