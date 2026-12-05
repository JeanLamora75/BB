from pathlib import Path
import json,csv,hashlib
from PIL import Image
import numpy as np
r=Path(__file__).parent
load=lambda p:json.loads((r/p).read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
reg=load('elf_ELF06B/anchors.json'); c=load('elf_ELF06C_audit.json'); d=load('elf_ELF06D_audit.json'); basep=r/reg['template']['path']; base=Image.open(basep).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS); basea=np.array(base); assert sha(basep)==reg['template']['sha256']
rows=[]; assets=[]
for k,v in sorted(reg['assets'].items()):
 p=r/v['source']; im=Image.open(p); a=np.array(im); alpha=a[:,:,3]; fmt=im.format=='PNG' and im.mode=='RGBA' and im.size==(512,512) and alpha.min()==0 and alpha.max()>0; h=sha(p); trace=next(z for z in d['assets'] if z['id']==k); match=h==v['sha256']==trace['expected']; render=np.array(Image.alpha_composite(base,im)); outside=bool(np.array_equal(render[alpha==0],basea[alpha==0])); anchors=v['anchors']; inside=all(0<=round(q['px512'][0])<512 and 0<=round(q['px512'][1])<512 and alpha[round(q['px512'][1]),round(q['px512'][0])]>0 for q in anchors.values()); masks=[z for z in c['masks'] if z['id']==k]; maskok=all(z['outside_alpha']==z['above_alpha']==0 and z['pixels']>0 and z['size']==[512,512] and z['mode']=='L' for z in masks); b=next((z for z in c['synthetic_protection_tests'] if z['id']==k),None); bok=bool(b and all(b[t]==0 for t in ['opening_outside_essential','essential_nonopaque','opening_nonopaque','protected_changed'])); assets.append(dict(id=k,sha256=h,source=v['source'],format_ok=fmt,hash_ok=match,outside_alpha_ok=outside,anchors_ok=inside,anchor_count=len(anchors),mask_count=len(masks),mask_ok=maskok,artistic_approval='explicit in conversation; S01–S05 confirmed at ELF-06E'))
 for n in range(1,47):
  status='A_VERIFIER'; note='Preuve normative individuelle insuffisante; qualification V2 requise.'
  if n==9: status='OK_LOCAL' if fmt else 'ECHEC'; note='PNG RGBA 512×512, transparent et non vide.'
  if n==12: status='OK_LOCAL' if match else 'ECHEC'; note='Validation artistique conversationnelle et empreinte concordante; S01–S05 explicitement confirmés.'
  if n==17: status='OK_LOCAL'; note='SHA-256 du gabarit vérifié; contrôle de cette exécution.'
  if n in (7,18): status='PARTIEL'; note=f'Composition isolée hors alpha identique: {outside}; ne démontre pas la provenance ou absence de peau importée.'
  if n in (10,16): status='PARTIEL'; note='Composition isolée locale Pillow exécutée; anciennes images IA rejetées; moteur officiel non exécuté.'
  if n in (25,31,35,39,40,41): status='DIFFERE'; note='ELF-07: matrice de compatibilité et adaptations réelles; les contrôles historiques ne suffisent pas.'
  if n in (26,27,28,29,30,31,36,37,38,39,40,41):
   if n==26 or (n in (27,28,29,30,31) and not k.startswith('B')) or (n>=36 and not k.startswith(('E','S'))): status='HORS_FAMILLE'; note='Non applicable directement à cette famille; obligation globale maintenue.'
  if n==27 and k.startswith('B'): status='PARTIEL'; note=f'Ancrages présents et dans alpha: {inside}; conformité sémantique et contrat V2 à confirmer.'
  if n==28 and k.startswith('B'): status='PARTIEL'; note=f'Deux masques, support correct: {maskok}, opacité et inclusion: {bok}; bouche fermée, contrat ouverture à confirmer.'
  if n in (29,30) and k.startswith('B'): status='PARTIEL'; note=f'Protection synthétique correcte: {bok}; aucun essai avec vraie pilosité.'
  if n==36 and k.startswith(('E','S')): status='PARTIEL'; note=f'Repères dans alpha: {inside}; versionnement et contrat V2 à confirmer.'
  if n>=42: status='DIFFERE'; note='ELF-08 à ELF-10: catalogue, sauvegarde définitive et publication vérifiée, après coiffures.'
  rows.append(dict(asset=k,regle=f'BB-GFX-{n:02}',statut=status,justification=note))
assert sha(basep)==reg['template']['sha256']; assert all(sha(r/z['source'])==z['sha256'] for z in assets)
from collections import Counter
out=r/'elf_ELF06E';out.mkdir(exist_ok=True)
with (out/'matrice.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.DictWriter(f,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
report=dict(assets=assets,counts=dict(Counter(z['statut'] for z in rows)),rules=46,mask_count=len(c['masks']),historical_render_hashes=sum(z['match'] for z in d['historical_renders']),template_sha256=sha(basep),limitations=['Audit local conservateur; aucune certification officielle.','Les règles sont celles déjà consultées dans le protocole de cette conversation; pas de nouvelle lecture distante.','Les résultats de protection et de traçabilité proviennent des scripts ELF06C/D réexécutés.'])
(out/'audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False,default=lambda x:x.item()));print(report['counts']);print({k:sum(z[k] for z in assets) for k in ['format_ok','hash_ok','outside_alpha_ok','anchors_ok','mask_ok']});print(sum(z['anchor_count'] for z in assets))
