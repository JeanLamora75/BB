"""Run from repository root: python _bmad-output/test-artifacts/portraits/v2/orc-male-face-v1/verify_import.py"""
from pathlib import Path
from PIL import Image, ImageChops
from jsonschema import Draft202012Validator
import json, hashlib, itertools
root=Path.cwd()
cat=json.loads((root/'scripts/portraits/v2/catalogues/orc-male-face-v1.json').read_text())
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def validate(name,x):
    s=json.loads((root/'scripts/portraits/v2/schemas'/f'{name}.schema.json').read_text())
    Draft202012Validator(s).validate(x)
def load(ref,mode,size):
    p=root/ref['path']; assert sha(p)==ref['sha256'],p
    with Image.open(p) as im:
        assert im.format=='PNG' and im.mode==mode and im.size==size,p
        return im.copy()
for t in cat['templates']:validate('template',t)
for c in cat['compatibility']:validate('compatibility',c)
for f in (root/'scripts/portraits/v2/manifests').glob('orc-*-face-v1.json'):validate('production-manifest',json.loads(f.read_text()))
t=cat['templates'][0]; base=load(t['source'],'RGBA',(1254,1254)).resize((512,512),Image.Resampling.LANCZOS)
a={}
for c in cat['components']:
    validate('component',c); im=load(c['layers'][0],'RGBA',(512,512)); m=load(c['masks'][0],'L',(512,512)); assert im.getchannel('A').tobytes()==m.tobytes(); a[c['componentId'][4:]]=im
assert len(a)==19
hashes=set()
for e,n,b in itertools.product(range(1,7),repeat=3):
    e,n,b=f'E{e:02}',f'N{n:02}',f'B{b:02}'
    seq=[e,b,n] if (n,b)==('N03','B01') else [e,n,b]
    if e=='E05':seq=[n,e,b]
    for t in ([],['T01']):
        im=base.copy(); union=Image.new('L',(512,512))
        for k in seq+t:
            im=Image.alpha_composite(im,a[k]); union=ImageChops.lighter(union,a[k].getchannel('A'))
        forbidden=union.point(lambda x:255 if not x else 0)
        assert not any(ImageChops.multiply(ch,forbidden).getbbox() for ch in ImageChops.difference(im,base).split())
        hashes.add(hashlib.sha256(im.tobytes()).hexdigest())
assert len(hashes)==432
print('19 PNG, 19 masques, 432 rendus locaux distincts; contrôle exploratoire uniquement, pas de qualification officielle.')
