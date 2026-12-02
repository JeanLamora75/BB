"""Production reproductible des candidats de pilosité, depuis le dépôt."""
import argparse
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/portraits/pilosity/historical/lot1-v2'))
from adaptive_v2 import compose, support, equal_inside

SIZE = (512, 512)
FIELDS = {'eyes', 'nose', 'eyebrows', 'mouth', 'hair', 'essential', 'opening',
          'clearance', 'nose_protection', 'component', 'color_mask'}
MASKS = {'essential', 'opening', 'clearance', 'nose_protection', 'color_mask'}

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def require(condition, message):
    if not condition:
        raise ValueError(message)

def resolve(root, name):
    p = (root / name).resolve()
    require(p.is_relative_to(root) and p.is_file(), f'Ressource absente ou hors dépôt : {name}')
    return p

def read(path, mode, size=SIZE):
    with Image.open(path) as im:
        require(im.format == 'PNG' and im.mode == mode and im.size == size,
                f'PNG invalide : {path} (attendu {mode} {size})')
        return im.copy()

def run(manifest, output, root=ROOT):
    root = root.resolve()
    manifest = manifest.resolve()
    cfg = json.loads(manifest.read_text(encoding='utf-8'))
    require(cfg['schema_version'] == 1 and cfg['status'] == 'candidate', 'Contrat candidat v1 requis')
    component = cfg['component']
    require(re.fullmatch(r'[A-Za-z0-9_-]+', component), 'Identifiant invalide')
    slot = cfg['slot']
    require(slot in ('mustache', 'beard', 'sideburns'), 'Slot invalide')
    faces = cfg['faces']
    require(len(faces) == 4 and len({f['id'] for f in faces}) == 4, 'Quatre visages distincts requis')
    base_path = resolve(root, cfg['base'])
    require(sha(base_path) == cfg['base_sha256'], 'SHA-256 gabarit incorrect')
    base = read(base_path, 'RGBA', (1254, 1254)).resize(SIZE, Image.Resampling.LANCZOS)
    paths = {base_path, manifest}
    loaded = []
    for f in faces:
        require(set(f) == FIELDS | {'id'} and re.fullmatch(r'[A-Za-z0-9_-]+', f['id']), 'Visage invalide')
        row = {}
        for k in FIELDS:
            p = resolve(root, f[k])
            paths.add(p)
            row[k] = read(p, 'L' if k in MASKS else 'RGBA')
        alpha = row['component'].getchannel('A')
        require(alpha.getbbox() is not None, 'Calque vide')
        require(not ImageChops.subtract(row['color_mask'], alpha).getbbox(), 'Masque couleur hors alpha')
        loaded.append((f['id'], row))
    before = {p: sha(p) for p in paths}
    output = output.resolve()
    require(not output.exists(), 'Répertoire de sortie déjà présent : écrasement interdit')
    results = []
    for ident, a in loaded:
        face = base.copy()
        for k in ('eyes', 'eyebrows', 'nose'):
            face.alpha_composite(a[k])
        result, audit = compose(face, a['mouth'], a['essential'], a['opening'],
            {slot: a['component']}, a['nose_protection'], {slot: a['clearance']}, exploratory=True)
        reference, _ = compose(face, a['mouth'], a['essential'], a['opening'],
            {}, a['nose_protection'], {}, exploratory=True)
        result.alpha_composite(a['hair'])
        reference.alpha_composite(a['hair'])
        outside = ImageChops.invert(support(a['component'].getchannel('A')))
        protected = ImageChops.lighter(support(a['opening']), support(a['nose_protection']))
        require(equal_inside(reference, result, outside), 'Pixels hors composant modifiés')
        require(equal_inside(reference, result, protected), 'Pixels protégés modifiés après coiffure')
        delta = Image.new('L', SIZE)
        for channel in ImageChops.difference(reference, result).split():
            delta = ImageChops.lighter(delta, channel)
        changed = sum(delta.histogram()[1:])
        require(changed > 0, f'Composant entièrement invisible : {ident}')
        results.append((ident, result, reference, a, {**audit, 'changed_pixels': changed}))
    require(all(sha(p) == v for p, v in before.items()), 'Source modifiée')
    output.mkdir(parents=True)
    sheet = Image.new('RGB', (1024, 1064), '#e9e9e9')
    draw = ImageDraw.Draw(sheet)
    for i, (ident, result, reference, a, audit) in enumerate(results):
        result.save(output / f'{component}-{ident}.png')
        reference.save(output / f'{component}-{ident}-reference.png')
        a['component'].save(output / f'{component}-{ident}-layer.png')
        a['color_mask'].save(output / f'{component}-{ident}-color-mask.png')
        x, y = i % 2 * 512, i // 2 * 532
        sheet.paste(result, (x, y), result)
        draw.text((x+10, y+514), ident, fill='black')
    sheet.save(output / 'assemblages.png')
    report = {'status': 'technical_pass_candidate', 'artistic_validation': 'pending',
              'compatibility': 'not_reviewed', 'component': component,
              'inputs': {str(p.relative_to(root)): v for p,v in sorted(before.items())},
              'faces': [{'id': ident, **audit} for ident, _, _, _, audit in results]}
    report['outputs'] = {p.name: sha(p) for p in sorted(output.glob('*.png'))}
    (output / 'audit.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps(report, ensure_ascii=False))
    return report

def archive(output, root=ROOT):
    # Archive de preuve CI, distincte de la sauvegarde homologuée BB-GFX-42.
    target = output / 'evidence.zip'
    report = json.loads((output / 'audit.json').read_text(encoding='utf-8'))
    with zipfile.ZipFile(target, 'x', zipfile.ZIP_DEFLATED) as z:
        for name, digest in report['inputs'].items():
            p = resolve(root, name)
            require(sha(p) == digest, f'Source modifiée : {name}')
            z.write(p, name)
        for p in sorted(output.iterdir()):
            if p != target:
                z.write(p, '_bmad-output/test-artifacts/portraits/production/' + report['component'] + '/' + p.name)
        for name in ('scripts/portraits/production_pipeline.py',
                     'scripts/portraits/pilosity/historical/lot1-v2/adaptive_v2.py'):
            z.write(root / name, name)
    with zipfile.ZipFile(target) as z:
        require(z.testzip() is None, 'Archive corrompue')
    return target

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    run(args.manifest, args.output)
    archive(args.output)
