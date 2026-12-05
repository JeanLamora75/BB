from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,numpy as np
r=Path('/mnt/data'); out=r/'elf_hair_review';out.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
reg=json.loads((r/'elf_ELF06B/anchors.json').read_text()); paths={k:r/v['source'] for k,v in reg['assets'].items()}; bp=r/reg['template']['path']; hairs={f'H{i:02}':r/'elf_hair_candidates/calques'/f'H{i:02}.png' for i in range(1,16)}
tracked={p:sha(p) for p in [bp,*paths.values(),*hairs.values()]};assert sha(bp)==reg['template']['sha256'];assert all(sha(paths[k])==v['sha256'] for k,v in reg['assets'].items())
base=Image.open(bp).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS); pol=json.loads((r/'elf_ELF07D/policies.json').read_text());e,s,n,b='E01','S01','N01','B01';face=base.copy()
for k in ([n,e] if pol[e+'_'+n]['order']=='N,E' else [e,n])+[s,b]:face=Image.alpha_composite(face,Image.open(paths[k]).convert('RGBA'))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19); board=Image.new('RGB',(5*320,3*350),'#e9e5e2');d=ImageDraw.Draw(board);records=[]
for j,(k,p) in enumerate(hairs.items()):
 h=Image.open(p).convert('RGBA');assert h.size==(512,512); a=np.array(h)[:,:,3];final=Image.alpha_composite(face,h);assert np.array_equal(np.array(final)[a==0],np.array(face)[a==0]); final.save(out/f'{k}.png');x=j%5*320;y=j//5*350;board.paste(final.convert('RGB').resize((320,320),Image.Resampling.LANCZOS),(x,y));d.text((x+12,y+322),k,font=font,fill='#222');records.append({'id':k,'hair_sha256':sha(p),'render_sha256':sha(out/f'{k}.png'),'outside_hair_alpha_unchanged':True})
assert all(sha(p)==v for p,v in tracked.items());assert len({v['render_sha256'] for v in records})==15
board.save(r/'elf_hair_review_15.png');(out/'audit.json').write_text(json.dumps({'face':[e,s,n,b],'source_template_sha256':sha(bp),'unchanged_sources':len(tracked),'renders':records,'status':'local exploratory; existing hair layers unchanged; not official V2'},indent=2));print('15 distinct renders;',len(tracked),'unchanged files')
