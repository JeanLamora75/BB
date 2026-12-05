from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,copy
r=Path(__file__).parent; out=r/'elf_ELF06B';out.mkdir(exist_ok=True);(out/'calques').mkdir(exist_ok=True);(out/'renders').mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
reg=json.loads((r/'elf_ELF05_resolved/anchors.json').read_text()); newreg=copy.deepcopy(reg)
basepath=r/reg['template']['path']; base=Image.open(basepath).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
tracked={r/v['source']:v['sha256'] for v in reg['assets'].values()};tracked[basepath]=reg['template']['sha256'];tracked.update({p:sha(p) for p in (r/'elf_ELF04_refined').glob('masks_*/*.png')});assert all(sha(p)==h for p,h in tracked.items())
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
board=Image.new('RGB',(960,9*245+60),'#eeeae6');d=ImageDraw.Draw(board);d.text((20,15),'ELF-06B | Avant / Après — compositions Pillow',font=font,fill='#222');records=[]
for i in range(1,10):
 k=f'B{i:02}';p=r/reg['assets'][k]['source']; a=np.array(Image.open(p));assert a.shape==(512,512,4)
 m=np.array(Image.open(r/'elf_ELF04_refined/masks_essential'/f'{k}_essential.png').convert('L'));o=np.array(Image.open(r/'elf_ELF04_refined/masks_opening'/f'{k}_opening.png').convert('L'));s=m>0;assert np.all(a[:,:,3][s]>0) and not np.any((o>0)&~s)
 b=a.copy();b[:,:,3][s]=255;assert np.array_equal(a[:,:,:3],b[:,:,:3]) and np.array_equal(a[~s],b[~s]);assert np.array_equal(a[:,:,3]>0,b[:,:,3]>0)
 q=out/'calques'/f'{k}.png';Image.fromarray(b).save(q);newreg['assets'][k]['source']=str(q.relative_to(r));newreg['assets'][k]['sha256']=sha(q)
 keys=[f'E{i:02}',f'N{i:02}',f'S{i:02}'];bg=base.copy()
 for key in keys: bg=Image.alpha_composite(bg,Image.open(r/reg['assets'][key]['source']).convert('RGBA'))
 before=Image.alpha_composite(bg,Image.fromarray(a));after=Image.alpha_composite(bg,Image.fromarray(b));aa=np.array(before);bb=np.array(after);diff=np.any(aa!=bb,axis=2);assert not np.any(diff&~s)
 for label,im,x in [('avant',before,20),('apres',after,490)]:
  im.save(out/'renders'/f'{k}_{label}.png');tile=im.crop((180,175,332,315)).convert('RGB').resize((228,210),Image.Resampling.LANCZOS);y=60+(i-1)*245;board.paste(tile,(x+155,y+20));d.text((x,y+20),f'{k} {label}',font=small,fill='#222');d.text((x,y+45),f'E{i:02} N{i:02} S{i:02}',font=small,fill='#222')
 records.append(dict(id=k,source_sha256=sha(p),corrected_sha256=sha(q),essential_partial_before=int((s&(a[:,:,3]<255)).sum()),essential_partial_after=int((s&(b[:,:,3]<255)).sum()),opening_partial_before=int(((o>0)&(a[:,:,3]<255)).sum()),opening_partial_after=int(((o>0)&(b[:,:,3]<255)).sum()),changed_render_pixels=int(diff.sum()),max_rgb_delta=int(np.abs(aa[:,:,:3].astype(int)-bb[:,:,:3].astype(int)).max()),rgb_source_identical=True,outside_essential_identical=True))
assert all(sha(p)==h for p,h in tracked.items());newreg['status']='ELF06B_candidate_pending_visual_review';(out/'anchors.json').write_text(json.dumps(newreg,indent=2));(out/'audit.json').write_text(json.dumps(dict(records=records,tracked_unchanged=len(tracked),compositions=18,method='local Pillow, alpha only; masks unchanged'),indent=2));board.save(r/'elf_ELF06B_comparatif.png');print(records)
