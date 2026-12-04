from pathlib import Path
import json, hashlib
from PIL import Image
ROOT=Path(__file__).resolve().parents[4]
INV=ROOT/'docs/portraits/tattoos/T01-T10-20261204/inventory.json'
data=json.loads(INV.read_text())
base=Image.open(ROOT/'_bmad-output/test-artifacts/portraits/v2/production/tattoos/T01-T10-20261204/B01-witness.png').convert('RGBA')
for item in data['items']:
    for key in ('layer','mask','assembly'):
        p=ROOT/item[key]
        assert hashlib.sha256(p.read_bytes()).hexdigest()==item['sha256_'+key],p
    l=Image.open(ROOT/item['layer']); m=Image.open(ROOT/item['mask']); a=Image.open(ROOT/item['assembly']).convert('RGBA')
    assert l.mode=='RGBA' and l.size==(512,512)
    assert l.getchannel('A').tobytes()==m.tobytes()
    assert Image.alpha_composite(base,l).tobytes()==a.tobytes()
    assert all(x==y for x,y,z in zip(base.getdata(),a.getdata(),m.getdata()) if not z)
    print(item['id'], 'OK')
