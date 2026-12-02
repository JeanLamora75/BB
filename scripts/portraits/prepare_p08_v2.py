"""P08 V2: proportional offline registration; retain approved B10 exactly."""
from pathlib import Path
import json, shutil, hashlib
from PIL import Image
from production_pipeline import ROOT, run, archive
R=ROOT; A=R/'assets/portraits/species/human/male'; old='P08-v1'; name='P08-v2'
source=A/'sources/facial-hair'/old/'P08-v1-native.png'
native=Image.open(source).convert('RGBA'); cfg=json.loads((R/'scripts/portraits/production-manifests/P08-v1.json').read_text());cfg['component']=name
placements={'B01':(65,255),'B03':(65,248),'B07':(57,249)}
for f in cfg['faces']:
 b=f['id']
 if b=='B10': layer=Image.open(R/f['component']).copy()
 else:
  w,y=placements[b]; patch=native.resize((w,round(native.height*w/native.width)),Image.Resampling.LANCZOS);layer=Image.new('RGBA',(512,512));layer.paste(patch,((512-w)//2,y))
 for key,sub,im,suffix in [('component','parts',layer,'layer'),('color_mask','masks',layer.getchannel('A'),'color-mask')]:
  p=A/sub/'facial-hair/candidates'/name/f'{name}-{b}-{suffix}.png';p.parent.mkdir(parents=True,exist_ok=True);im.save(p);f[key]=str(p.relative_to(R))
m=R/'scripts/portraits/production-manifests/P08-v2.json';m.write_text(json.dumps(cfg,indent=2)+'\n');out=R/'_bmad-output/test-artifacts/portraits/production/P08-v2'; report=run(m,out)
oldout=out.parent/old
assert (out/'P08-v2-B10.png').read_bytes()==(oldout/'P08-v1-B10.png').read_bytes()
assert (out/'P08-v2-B10-layer.png').read_bytes()==(oldout/'P08-v1-B10-layer.png').read_bytes()
extra={'source':str(source.relative_to(R)),'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'placements_width_top':placements,'B10':'identical PNG and layer to V1','status':'candidate; B07 central gap constrained by original masks','artistic_validation':'pending'}
(out/'registration-audit.json').write_text(json.dumps(extra,indent=2)+'\n');archive(out)
print(report['faces'])
