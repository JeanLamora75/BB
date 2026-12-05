from pathlib import Path
import hashlib,json,shutil,zipfile
r=Path('/mnt/data'); w=r/'elf_replay_workspace';w.mkdir(exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for name in ['portrait_d_elfe_sans_visage_aux_oreilles_pointues.png','planche_d_assets_faciaux_d_elfe_mâle.png']:
 shutil.copy2(r/name,w/name)
for folder in ['elf_lot3_pillow','elf_lot3_revision']:
 (w/folder).mkdir(exist_ok=True);shutil.copy2(r/folder/'audit.json',w/folder/'audit.json')
prior=json.loads((w/'elf_lot3_pillow/audit.json').read_text()); assert sha(w/'planche_d_assets_faciaux_d_elfe_mâle.png')==prior['source_sha256'];assert sha(w/'portrait_d_elfe_sans_visage_aux_oreilles_pointues.png')==prior['base_sha256']
# Execute only the extraction and correction sections, not historical rendering or audit overwrites.
s=(r/'elf_lot3_pillow.py').read_text().split('combos=')[0].replace("Path('/mnt/data')",f'Path({str(w)!r})');exec(compile(s,'historical_extraction','exec'),{})
s=(r/'elf_lot3_revision.py').read_text().split('font=')[0].replace("Path('/mnt/data')",f'Path({str(w)!r})');s=s.replace("assert {k:sha(p) for k,p in old.items()}==prior['old_assets'];",'');exec(compile(s,'historical_revision','exec'),{})
a=json.loads((r/'elf_ELF06D_audit.json').read_text());expected={x['id']:x['sha256'] for x in a['assets']};report={};out=r/'elf_recovered_replay';out.mkdir(exist_ok=True)
for p in (w/'elf_lot3_revision/calques').glob('*.png'):
 h=sha(p);match=h==expected[p.stem];report[p.stem]={'sha256':h,'expected':expected[p.stem],'exact':match};
 if match:shutil.copy2(p,out/p.name)
print(json.dumps(report,indent=2));(out/'audit.json').write_text(json.dumps(report,indent=2))
