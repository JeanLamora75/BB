"""Audit non destructif des ressources portraits restaurées. Exécuter depuis le dépôt."""
from pathlib import Path
from PIL import Image, ImageChops
import hashlib, json, collections, sys
R=Path(__file__).resolve().parents[2]
A=R/'assets/portraits/species/human/male'
O=R/'_bmad-output/test-artifacts/portraits/audit'
O.mkdir(parents=True,exist_ok=True)
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
manifest=json.loads((A/'recovery-manifest.json').read_text())
records=[]; errors=[]; gaps=[]; hashes=collections.defaultdict(list)
for row in manifest['files']:
    p=R/row['destination']; s=R/row['source']
    rec={'path':row['destination'],'status':row['status']}
    try:
        rec['sha256']=sha(p); hashes[rec['sha256']].append(rec['path'])
        rec['source_identical']=rec['sha256']==sha(s)
        if not rec['source_identical']: errors.append(rec['path']+': source mismatch')
        if p.suffix.lower()=='.png':
            with Image.open(p) as im: im.verify()
            with Image.open(p) as im:
                im.load(); rec.update(size=list(im.size),mode=im.mode)
                if '/parts/' in rec['path']:
                    if im.size!=(512,512) or im.mode!='RGBA': errors.append(rec['path']+': format')
                    alpha=im.convert('RGBA').getchannel('A')
                    rec['alpha_extrema']=alpha.getextrema(); rec['bbox']=alpha.getbbox()
                    if alpha.getextrema()[0]!=0 or not alpha.getbbox(): errors.append(rec['path']+': transparency')
                if '/masks/' in rec['path'] and im.size!=(512,512): errors.append(rec['path']+': mask dimensions')
    except Exception as e: errors.append(rec['path']+': '+str(e))
    records.append(rec)
base=A/'base/human-male-base-original.png'
expected='17da55f4c3f1b67b21267e7365f88835566f1639ae77896da072980e58624844'
if sha(base)!=expected: errors.append('original base SHA256 mismatch')
b=Image.open(base).convert('RGBA').resize((512,512),Image.Resampling.LANCZOS)
def compose(name,paths):
    out=b.copy(); union=Image.new('L',b.size)
    for p in paths:
        l=Image.open(A/p).convert('RGBA')
        assert l.size==b.size
        union=ImageChops.lighter(union,l.getchannel('A'))
        out.alpha_composite(l)
    outside=union.point(lambda a:255 if a==0 else 0)
    assert all(not ImageChops.multiply(c,outside).getbbox() for c in ImageChops.difference(b,out).split())
    out.save(O/(name+'.png'))
    return {'name':name,'outside_changed':0,'status':'exploratory'}
tests=[]
for name,paths in [('reference',['parts/eyes/E01-layer.png','parts/noses/N01-layer.png','parts/eyebrows/S01-layer.png','parts/mouths/B01-layer.png']),('smile-B10',['parts/eyes/E04-layer.png','parts/noses/N01-layer.png','parts/eyebrows/S01-layer.png','parts/mouths/B10-layer.png']),('variant-3',['parts/eyes/E03-layer.png','parts/noses/N05-layer.png','parts/eyebrows/S03-layer.png','parts/mouths/B08-layer.png','parts/hair/C02-layer.png'])]:
    try: tests.append(compose(name,paths))
    except Exception as e: errors.append(name+': '+str(e))
for p in ['parts/mouths/B03-layer.png','masks/eyebrows/S07-color-mask.png']:
    if not (A/p).exists(): gaps.append(p)
gaps.extend(['P01-P10 latest individual layers not established','mouth opening/essential masks and eye/brow adaptive profiles not fully established','visual homologation and full Cartesian compatibility not executed'])
report={'records':records,'errors':errors,'gaps':gaps,'assemblies':tests,'duplicate_sha256':[v for v in hashes.values() if len(v)>1],'base_sha256':sha(base),'scope':'classified recovery manifest; not artistic homologation'}
(O/'report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps({'files':len(records),'errors':errors,'gaps':gaps,'assemblies':tests},ensure_ascii=False))
# Portable input bundle: exact repository bytes, no generated replacements.
import zipfile
with zipfile.ZipFile(O/'portrait-inputs.zip','w',zipfile.ZIP_DEFLATED) as z:
    for row in manifest['files']:
        p=R/row['destination']
        if p.is_file(): z.write(p,row['destination'])
    z.write(A/'recovery-manifest.json',str((A/'recovery-manifest.json').relative_to(R)))
    z.write(Path(__file__),str(Path(__file__).relative_to(R)))
sys.exit(bool(errors))
