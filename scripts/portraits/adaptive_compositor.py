"""Compositeur PNG du spike BB. Aucun dessin, aucune IA, aucun recalage runtime."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageChops

SIZE = (512, 512)
SLOTS = ('beard', 'sideburns', 'mustache')
ANCHORS = ('mouth-center', 'mouth-corner-image-left', 'mouth-corner-image-right', 'lip-upper-center', 'lip-lower-center')


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def load(path, mode, native=False):
    with Image.open(path) as im:
        if im.format != 'PNG' or im.mode != mode or (not native and im.size != SIZE):
            raise ValueError(f'PNG {mode} invalide : {path}')
        return im.copy()


def validate(im, mode):
    if im.mode != mode or im.size != SIZE:
        raise ValueError(f'Calque attendu : {mode} 512 x 512')


def subset(a, b):
    return ImageChops.subtract(a, b).getbbox() is None


def support(mask):
    return mask.point([0] + [255] * 255)


def clip(layer, keep):
    result = layer.copy()
    result.putalpha(ImageChops.multiply(layer.getchannel('A'), keep))
    return result


def split_hair(layer, selectors):
    """Partition binaire exhaustive du support alpha, sans perte de texture."""
    validate(layer, 'RGBA')
    if set(selectors) != set(SLOTS):
        raise ValueError('Trois sélecteurs requis')
    union = Image.new('L', SIZE)
    result = {}
    for slot in SLOTS:
        mask = selectors[slot]
        validate(mask, 'L')
        if any(v not in (0, 255) for v in mask.getdata()):
            raise ValueError('Sélecteurs binaires requis')
        if ImageChops.multiply(union, mask).getbbox():
            raise ValueError('Sélecteurs superposés')
        union = ImageChops.lighter(union, mask)
        result[slot] = clip(layer, mask)
    if not subset(support(layer.getchannel('A')), union):
        raise ValueError('Partition incomplète')
    return result


def compose(base, mouth, essential, opening, hair, lip_clearance=None):
    """Les masques L sont des coefficients alpha, pas des calques de peau."""
    for im in (base, mouth, *hair.values()):
        validate(im, 'RGBA')
    for im in (essential, opening):
        validate(im, 'L')
    if not set(hair) <= set(SLOTS):
        raise ValueError('Slot de pilosité inconnu')
    clearance = lip_clearance or {}
    if not set(clearance) <= set(hair):
        raise ValueError('Masque pour slot absent')
    if not subset(opening, essential) or not subset(support(essential), support(mouth.getchannel('A'))):
        raise ValueError('Masques buccaux incohérents')
    # L'ouverture protégée doit être réellement opaque dans la bouche.
    if not subset(support(opening), mouth.getchannel('A')):
        raise ValueError('Ouverture buccale non opaque')
    result = base.copy()
    clean = clip(mouth, essential)
    result.alpha_composite(clean)
    affected = support(clean.getchannel('A'))
    for slot in SLOTS:
        if slot not in hair:
            continue
        extra = clearance.get(slot, Image.new('L', SIZE))
        validate(extra, 'L')
        if not subset(extra, essential):
            raise ValueError('Dégagement hors zone essentielle')
        blocked = ImageChops.lighter(support(opening), extra)
        effective = clip(hair[slot], ImageChops.invert(blocked))
        result.alpha_composite(effective)
        affected = ImageChops.lighter(affected, support(effective.getchannel('A')))
    # Vérification sur les quatre canaux, y compris les pixels transparents.
    for channel in ImageChops.difference(base, result).split():
        if ImageChops.multiply(channel, ImageChops.invert(affected)).getbbox():
            raise AssertionError('Modification hors masque')
    return result, {'outside_pixels': affected.histogram()[0], 'outside_changed': 0}


def render(manifest, output, exploratory=False):
    path = Path(manifest)
    cfg = json.loads(path.read_text(encoding='utf-8'))
    root = path.parent
    base_path = root / cfg['base']
    before = digest(base_path)
    if before != cfg['base_sha256']:
        raise ValueError('Empreinte du gabarit incorrecte')
    if cfg['schema_version'] != 1 or not cfg['template_id']:
        raise ValueError('Contrat de gabarit invalide')
    anchors = cfg['anchors']
    for key in ANCHORS:
        xy = anchors[key]
        if len(xy) != 2 or not all(type(v) is int and 0 <= v < 512 for v in xy):
            raise ValueError(f'Ancrage invalide : {key}')
    def read(entry, mode):
        return load(root / entry, mode)
    m = cfg['mouth']
    entries = [m, *cfg.get('hair', {}).values()]
    for entry in entries:
        if entry['template_id'] != cfg['template_id'] or entry['base_sha256'] != before:
            raise ValueError('Composant incompatible avec le gabarit')
        if not exploratory and entry['status'] != 'homologated':
            raise ValueError('Composant non homologué : test bloqué')
    base = load(base_path, 'RGBA', native=True)
    if base.size != SIZE:
        base = base.resize(SIZE, Image.Resampling.LANCZOS)
    hair = {k: read(v['layer'], 'RGBA') for k, v in cfg.get('hair', {}).items()}
    result, audit = compose(base, read(m['layer'], 'RGBA'), read(m['essential'], 'L'), read(m['opening'], 'L'), hair, {k: read(v, 'L') for k, v in m.get('lip_clearance', {}).items()})
    if digest(base_path) != before:
        raise AssertionError('Gabarit modifié')
    if Path(output).resolve() in {p.resolve() for p in [base_path, root / m['layer'], root / m['essential'], root / m['opening'], *(root / v['layer'] for v in cfg.get('hair', {}).values()), *(root / v for v in m.get('lip_clearance', {}).values())]}:
        raise ValueError('Écrasement de source interdit')
    result.save(output, format='PNG')
    return {**audit, 'base_sha256': before, 'exploratory': exploratory, 'compatibility': 'not_reviewed'}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest')
    parser.add_argument('output')
    parser.add_argument('--exploratory', action='store_true')
    args = parser.parse_args()
    print(json.dumps(render(args.manifest, args.output, args.exploratory), ensure_ascii=False))
