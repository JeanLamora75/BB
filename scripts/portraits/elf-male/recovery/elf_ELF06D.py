from pathlib import Path
import hashlib,json
from PIL import Image
import numpy as np
r=Path(__file__).parent
load=lambda p:json.loads((r/p).read_text())
sha=lambda p:hashlib.sha256((r/p).read_bytes()).hexdigest()
reg=load('elf_ELF06B/anchors.json'); lot=load('elf_lot3_revision/audit.json'); old={**lot['old_assets'],**lot['new_assets']}; s=load('elf_qualification_step01/audit.json'); b=load('elf_ELF06B/audit.json'); c=load('elf_ELF06C_audit.json'); mouth=load('elf_mouth_revision/audit.json')
expected={**old,**{v['id']:v['sha256'] for v in s['candidates']},**{v['id']:v['corrected_sha256'] for v in b['records']}}
rows=[]
for k,v in sorted(reg['assets'].items()):
 h=sha(v['source']); pending=k in {f'S{i:02}' for i in range(1,6)}; rows.append(dict(id=k,path=v['source'],sha256=h,expected=expected[k],match=h==expected[k]==v['sha256'],approval='pending_explicit_ELF01' if pending else 'approved_in_conversation'))
maskrows=[]
for v in c['masks']:
 k,t=v['id'],v['type']; p=f'elf_ELF02_refined/masks/{k}_iris.png' if t=='iris' else f'elf_ELF03_refined/masks/{k}_recolor.png' if t=='recolor' else f'elf_ELF04_refined/masks_{t}/{k}_{t}.png'; maskrows.append(dict(id=k,type=t,path=p,match=sha(p)==v['sha256'],source_match=sha(reg['assets'][k]['source'])==v['source_sha256']))
# independently verify opacity-only changes against pre-correction sources
br=[]
for v in b['records']:
 k=v['id']; p=('elf_mouth_revision' if int(k[1:])<=6 else 'elf_lot3_revision')+'/calques/'+k+'.png'; a=np.array(Image.open(r/p)); z=np.array(Image.open(r/reg['assets'][k]['source'])); m=np.array(Image.open(r/f'elf_ELF04_refined/masks_essential/{k}_essential.png'))>0; br.append(dict(id=k,old_hash_match=sha(p)==v['source_sha256'],rgb_equal=bool(np.array_equal(a[:,:,:3],z[:,:,:3])),outside_equal=bool(np.array_equal(a[~m],z[~m])),opaque=bool(np.all(z[:,:,3][m]==255))))
base=sha(reg['template']['path'])==reg['template']['sha256']==lot['base_sha256']==s['base_sha256']==mouth['base_sha256']
# verify historical render hashes from both validated sets
renders=[]
for folder,audit in [('elf_mouth_revision',mouth),('elf_lot3_revision',lot)]:
 for v in audit['assemblages']:
  p=folder+'/'+'_'.join(v['ids'])+'.png'; renders.append(dict(path=p,match=(r/p).exists() and sha(p)==v['sha256']))
report=dict(assets=rows,masks=maskrows,bouches=br,template_match=base,historical_renders=renders,limitations=['Artistic approval inferred from explicit conversation for lots and ELF-06B; no signed per-file approval manifest.','S01-S05 replacement candidates not explicitly approved in ELF-01; ELF-03 approval concerns masks.'])
(r/'elf_ELF06D_audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));print('assets',len(rows),sum(x['match'] for x in rows),'masks',len(maskrows),sum(x['match'] and x['source_match'] for x in maskrows),'bouches',br,'base',base,'renders',len(renders),sum(x['match'] for x in renders));print('mismatches',[x for x in rows+maskrows+renders if not x['match']])
