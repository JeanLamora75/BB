from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json,hashlib
r=Path(__file__).parent; reg=json.loads((r/'elf_ELF06B/anchors.json').read_text()); sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest(); tracked={}; rows=[]; tests=[]
for k,v in sorted(reg['assets'].items()):
 p=r/v['source']; tracked[p]=sha(p); assert tracked[p]==v['sha256']; a=np.array(Image.open(p).convert('RGBA')); alpha=a[:,:,3]; paths={}
 if k.startswith('E'):paths={'iris':r/'elf_ELF02_refined/masks'/f'{k}_iris.png'}
 if k.startswith('S'):paths={'recolor':r/'elf_ELF03_refined/masks'/f'{k}_recolor.png'}
 if k.startswith('B'):paths={t:r/'elf_ELF04_refined'/f'masks_{t}'/f'{k}_{t}.png' for t in ['essential','opening']}
 mm={}
 for t,q in paths.items():
  tracked[q]=sha(q); im=Image.open(q); m=np.array(im.convert('L')); mm[t]=m; s=m>0; b=a.copy(); b[s,:3]=[37,210,130]; rows.append(dict(id=k,type=t,sha256=sha(q),source_sha256=sha(p),format=im.format,mode=im.mode,size=im.size,pixels=int(s.sum()),outside_alpha=int((s&(alpha==0)).sum()),above_alpha=int((m>alpha).sum()),partial_source=int((s&(alpha<255)).sum()),outside_mask_unchanged=bool(np.array_equal(a[~s],b[~s])),alpha_unchanged=bool(np.array_equal(alpha,b[:,:,3]))))
 if 'essential' in mm:
  s=mm['essential']>0; o=mm['opening']>0; # synthetic opaque contrasting layer, not actual hair; test binary protection contract
  bg=np.zeros_like(a); bg[:]=[35,45,65,255]; overlay=np.zeros_like(a); overlay[:]=[170,70,30,255]; overlay[s,3]=0
  original=np.array(Image.alpha_composite(Image.fromarray(bg),Image.fromarray(a))); result=np.array(Image.alpha_composite(Image.fromarray(original),Image.fromarray(overlay)))
  tests.append(dict(id=k,opening_outside_essential=int((o&~s).sum()),essential_nonopaque=int((s&(alpha!=255)).sum()),opening_nonopaque=int((o&(alpha!=255)).sum()),protected_changed=int((np.any(original!=result,axis=2)&s).sum()),outside_protected_changed=int((np.any(original!=result,axis=2)&~s).sum())))
base=r/reg['template']['path'];tracked[base]=sha(base);assert tracked[base]==reg['template']['sha256']; assert all(sha(p)==h for p,h in tracked.items()); out=dict(masks=rows,synthetic_protection_tests=tests,tracked_unchanged=len(tracked),limitations=['Synthetic binary protection only; not official V2 or real hair','Semantic mask accuracy not proved by support checks','Closed mouths: line masks, not proven V2 cavity contract']);(r/'elf_ELF06C_audit.json').write_text(json.dumps(out,indent=2));print('masks',len(rows),'bad', [x for x in rows if x['outside_alpha'] or x['above_alpha'] or not x['pixels'] or x['size']!=(512,512) or x['mode']!='L']);print(tests);print('tracked',len(tracked))
