from pathlib import Path
from PIL import Image, ImageChops
import hashlib, json, subprocess
R=Path(__file__).resolve().parents[2]
O=R/'_bmad-output/test-artifacts/portraits/transfer'
records=[]
for n in ('1k','10k','100k','3m'):
 p=O/f'connector-{n}.png'
 with Image.open(p) as im: im.verify()
 with Image.open(p) as im: im.load(); records.append({'file':p.name,'size':p.stat().st_size,'dimensions':list(im.size),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
src=R/'assets/portraits/species/human/male/parts/mouths/B03-layer.png'
expected='f12b4c63d60fe5310d3d8c43e6b85a0d82861dea176eb3d69626511a71eba7b8'
assert hashlib.sha256(src.read_bytes()).hexdigest()==expected
with Image.open(src) as im:
 assert im.mode=='RGBA' and im.size==(512,512)
 out=O/'python-B03-roundtrip.png'
 im.save(out)
 with Image.open(out) as check: assert all(not c.getbbox() for c in ImageChops.difference(im,check).split())
records.append({'file':out.name,'size':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'pixel_identity':True,'source_sha256':expected})
(O/'python-report.json').write_text(json.dumps(records,indent=2)+'\n')
print(json.dumps(records))
