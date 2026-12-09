"""Rejoue les scripts historiques dans un dossier de travail neuf, sans modifier le dépôt."""
import argparse, csv, hashlib, json, shutil, subprocess, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
D=ROOT/'_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl03'
E=ROOT/'_bmad-output/test-artifacts/world/wl03'
C=json.loads((ROOT/'scripts/world/catalogues/wl03.json').read_text())
p=argparse.ArgumentParser();p.add_argument('stage',choices=['b06_v3','b07_v3','b08','b08_corrections']);p.add_argument('output',type=Path);args=p.parse_args();out=args.output.resolve();out.mkdir(parents=True,exist_ok=False)
for r in C['resources']:
 s=ROOT/r['original']['path'];assert hashlib.sha256(s.read_bytes()).hexdigest()==r['original']['sha256'];shutil.copyfile(s,out/r['source_filename'])
shutil.copyfile(D/'WL03-1b-regions.svg',out/'WL03-1b-regions.svg')
shutil.copyfile(D/'WL02-destinations-50-snapshot.csv',out/'WL02-destinations-50.csv')
for f in (E/'audit').glob('*.json'):shutil.copyfile(f,out/f.name)
shutil.copyfile(E/'audit/WL03-B06-audit.csv',out/'WL03-B06-audit.csv')
for f in (E/'maps').glob('*.png'):shutil.copyfile(f,out/f.name)
s=(Path(__file__).parent/'historical'/f'{args.stage}.py').read_text();s=s.replace("Path('/mnt/data')",f'Path({str(out)!r})');script=out/'replay_stage.py';script.write_text(s);subprocess.run([sys.executable,str(script)],check=True)
