"""Read-only WL05.5 input audit. No RUN assets are generated or certified."""
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
CHECKPOINT = '_bmad-output/planning-artifacts/architecture/spike-world/checkpoint-wl03'
ART = '_bmad-output/test-artifacts/world/wl03'
MARKERS = {'B04-M01', 'B04-V01', 'B04-P01', 'B04-L01'}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def inside(root, relative):
    path = (root / relative).resolve()
    require(not Path(relative).is_absolute() and path.is_relative_to(root.resolve()), 'Invalid path: ' + relative)
    return path


def audit_png(path, expected, dimensions, mode, marker=False):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    require(digest == expected, f'SHA-256 mismatch: {path}')
    with Image.open(path) as image:
        require(image.format == 'PNG' and list(image.size) == list(dimensions) and image.mode == mode, f'PNG metadata mismatch: {path}')
        image.verify()
    result = {'sha256': digest, 'bytes': path.stat().st_size, 'dimensions': list(dimensions), 'mode': mode}
    with Image.open(path) as image:
        image.load()
        if marker:
            require(image.mode == 'RGBA', f'Alpha required: {path}')
            alpha = image.getchannel('A')
            lo, hi = alpha.getextrema()
            require(lo == 0 and hi > 128, f'Invalid transparency: {path}')
            result['alphaRange'] = [lo, hi]
            result['alphaBounds'] = {str(t): list(alpha.point(lambda v: 255 if v > t else 0).getbbox()) for t in (0, 8, 20, 24, 128)}
            result['anchorStatus'] = 'visual-validation-required'
    return result


def reference_frame(code, points=()):
    require(re.fullmatch(r'R(?:0[0-9]|1[0-2])', code), 'Unknown map: ' + code)
    if code == 'R00':
        s, x, y, w, h, top, bottom = 2, 0, 0, 2896, 2172, 126, 88
    elif code == 'R01':
        s, x, y, w, h, top, bottom = 3, -45, 35, 1530, 2010, 120, 96
    else:
        require(points, 'Missing geometry: ' + code)
        xs, ys = [p['x'] for p in points], [p['y'] for p in points]
        require(all(math.isfinite(v) for v in xs + ys), 'Non-finite geometry')
        pad = 65 if int(code[1:]) <= 4 else 68
        s = 4 if code == 'R12' else 3
        x, y = min(xs) - pad, min(ys) - pad
        w = math.ceil((max(xs) - min(xs) + 2 * pad) * s)
        h = math.ceil((max(ys) - min(ys) + 2 * pad) * s)
        top, bottom = (110, 80) if pad == 65 else (112, 82)
    return {'viewBounds': [x, y, w / s, h / s], 'mapPixels': [w, h], 'frame': [top, bottom],
            'dimensions': [w, h + top + bottom], 'transform': [s, 0, 0, s, -s * x, top - s * y],
            'status': 'historical-reference-only'}


def read_json(root, relative):
    return json.loads(inside(root, relative).read_text(encoding='utf-8'))


def audit(root):
    manifest = {}
    for line in inside(root, CHECKPOINT + '/SHA256SUMS-FINAL.txt').read_text(encoding='utf-8').splitlines():
        match = re.fullmatch(r'([0-9a-f]{64})\s+\*?(.+)', line)
        require(match, 'Invalid manifest entry')
        sha, path = match.groups()
        require(path not in manifest and inside(root, path).is_file(), 'Missing or duplicate manifest path: ' + path)
        manifest[path] = sha
    require(len(manifest) == 162, 'Unexpected WL03 manifest count')
    catalogue = read_json(root, 'scripts/world/catalogues/wl03.json')
    resources = catalogue['resources']
    require(len(resources) == 32 and len({r['id'] for r in resources}) == 32, 'Unexpected original count')
    require({r['id'] for r in resources if r['id'].startswith('B04-')} == MARKERS, 'Invalid marker catalogue')
    output = []
    paths = set()
    for resource in resources:
        for role in ('original', 'preferred'):
            entry = resource[role]
            path, sha = entry['path'], entry['sha256']
            require(manifest.get(path) == sha, 'Catalogue/manifest mismatch: ' + path)
            if role == 'preferred' and path == resource['original']['path']:
                continue
            require(path not in paths, 'Duplicate asset path: ' + path)
            paths.add(path)
            info = audit_png(inside(root, path), sha, resource['dimensions'], resource['mode'], resource['id'] in MARKERS)
            output.append({'id': resource['id'], 'category': 'SRC' if role == 'original' else 'REV', 'path': path, **info})
    require(len(paths) == 38, 'Unexpected distinct source/revision count')
    # The existing reader checks the five immutable source blobs before parsing.
    script = "import {readPilotSources} from './scripts/world/runtime/read-pilot.mjs'; console.log(JSON.stringify(readPilotSources()))"
    pilot = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=root, text=True, encoding='utf-8'))
    regions = {r['regionId']: r for r in pilot['regions']}
    cards = read_json(root, ART + '/audit/c05-v2/controle.json')['cards']
    require(len(cards) == 13 and {c['code'] for c in cards} == {f'R{i:02}' for i in range(13)}, 'Incomplete atlas')
    for card in cards:
        code = card['code']
        points = [] if code == 'R00' else [p for s in pilot['surfaces'] if s['territoryId'] in regions[code]['territoryIds'] for ring in s['rings'] for p in ring]
        frame = reference_frame(code, points)
        require(frame['dimensions'] == card['dimensions'], 'Historical frame mismatch: ' + code)
        path = ART + '/maps/c05-v2/' + code + '.png'
        sha = card['output_sha256']
        require(manifest.get(path) == sha, 'Atlas/manifest mismatch: ' + code)
        info = audit_png(inside(root, path), sha, card['dimensions'], 'RGB')
        output.append({'id': code, 'category': 'REF', 'path': path, **info, 'referenceFrame': frame})
    return {'status': 'inputs-verified-not-runtime-certified', 'manifestPaths': len(manifest), 'assets': output}


if __name__ == '__main__':
    try:
        print(json.dumps(audit(ROOT), ensure_ascii=False, indent=2))
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        print('WL05.5 audit failed: ' + str(error), file=sys.stderr)
        sys.exit(1)
