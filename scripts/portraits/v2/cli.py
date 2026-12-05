"""Produce deterministic candidate evidence from committed PNG resources."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import shutil
import tempfile
from PIL import Image, ImageChops
from .compositor import compose, contact_sheet, CompositionError
from .resolver import resolve, _blob, write_resolved
from .contracts import read_json
from .occlusion import Layer, assemble
from .context_packet import summarize
from .matrix import validate_production_matrix
from .rule_evidence import write_rule_evidence
from .matrix_binding import bind, apply_skin_depth
from .strategies import (anchored_candidate, palette_candidate, facial_hair_candidate,
                         eyebrow_candidate, equipment_candidate)


def produce(root, commit, manifest, catalogue_path, output):
    output = Path(output)
    if output.exists() or output.is_symlink():
        raise FileExistsError(output)
    if manifest.get('mode') not in ('candidate', 'exploratory'):
        raise CompositionError('Homologation requires independent approval')
    resolved = resolve(root, commit, manifest, catalogue_path)
    component = resolved['component']
    hashes = {}

    def load(ref, mode, size):
        path = ref['path']
        data = _blob(root, commit, path)
        digest = hashlib.sha256(data).hexdigest()
        if digest != ref['sha256']:
            raise CompositionError(f'SHA-256 mismatch: {path}')
        hashes[path] = digest
        with Image.open(io.BytesIO(data)) as image:
            if image.format != 'PNG' or image.mode != mode or image.size != size:
                raise CompositionError(f'Invalid image: {path}')
            return image.copy()

    source = resolved['template']['source']
    native = load(source, 'RGBA', (source['nativeWidth'], source['nativeHeight']))
    if native.size == (512, 512):
        base = native.copy()
    elif (native.width == native.height and
          resolved['profiles']['anchor'].get('normalization') == 'resize-square-lanczos'):
        base = native.resize((512, 512), Image.Resampling.LANCZOS)
    else:
        raise CompositionError('Explicit supported normalization required')
    layers = [load(ref, 'RGBA', (512, 512)) for ref in component['layers']]
    masks = [ref for ref in component['masks'] if ref['maskId'] == 'support']
    if len(masks) != 1:
        raise CompositionError('Exactly one explicit support mask required')
    support = load(masks[0], 'L', (512, 512))
    profile = resolved['profiles']['scenario']
    scenarios = profile.get('scenarios', [])
    count = profile.get('requiredCount')
    if type(count) is not int or count < 1 or len(scenarios) != count:
        raise CompositionError('Incorrect scenario count')
    matrix_status = validate_production_matrix(resolved, scenarios)
    matrix_status.update(bind(root, commit, resolved, scenarios, load))
    if matrix_status.get('coverageStatus') == 'PASS' and matrix_status.get('resourceBindingStatus') != 'PASS':
        matrix_status['compatibilityStatus'] = 'BLOCKED'
        matrix_status['compatibilityReason'] = 'Actual immutable resource bindings not established'
    ids = set()
    results = []
    controls = []
    for scenario in scenarios:
        sid = scenario['scenarioId']
        if not isinstance(sid, str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]*', sid) or sid in ids:
            raise CompositionError('Invalid or duplicate scenario ID')
        ids.add(sid)
        strategy = component['compositionStrategy']
        shaved = (strategy == 'facial-hair' and len(scenario.get('matrixCase', [])) == 2
                  and scenario['matrixCase'][1] == 'shaved')
        scenario_base = base
        if sid in matrix_status.get('skinDepthBindings', {}):
            scenario_base = apply_skin_depth(base, resolved, scenario, load)
        head_hair=matrix_status.get('headHairBindings',{}).get(sid)
        rear_ref=None
        if head_hair is not None:
            if strategy not in ('standard-overlay','skin-overlay') or 'edges' in scenario or 'protected' in scenario:
                raise CompositionError('Paired head hair requires the ordered overlay context')
            rear_ref=head_hair['back']
            scenario_base=Image.alpha_composite(load(rear_ref,'RGBA',(512,512)),scenario_base)
        def is_rear(ref):
            return rear_ref is not None and (ref['path'],ref['sha256'])==(rear_ref['path'],rear_ref['sha256'])
        if strategy == 'anchored-overlay':
            witness, result = anchored_candidate(scenario_base, layers, support, resolved, scenario, load)
        elif strategy == 'equipment':
            witness, result = equipment_candidate(scenario_base, layers, support, resolved, scenario, load)
        elif any(key in scenario for key in ('edges', 'protected')):
            if 'edges' not in scenario or 'protected' not in scenario:
                raise CompositionError('Graph edges and protected mask required together')
            if component['compositionStrategy'] not in ('standard-overlay', 'skin-overlay'):
                raise CompositionError('Unsupported strategy')
            protected = load(scenario['protected'], 'L', (512, 512))
            context_layers = [Layer(ref['id'], ref['category'],
                                    load(ref, 'RGBA', (512, 512)),
                                    load(ref['support'], 'L', (512, 512)))
                              for ref in scenario['before'] + scenario['after']]
            candidate_layers = [Layer(f'candidate-{i}', component['categoryId'], image, support)
                                for i, image in enumerate(layers)]
            result, order = assemble(scenario_base, context_layers + candidate_layers,
                                     scenario['edges'], protected)
            context_ids = {layer.id for layer in context_layers}
            witness_order = [key for key in order if key in context_ids]
            witness, _ = assemble(base, context_layers,
                                  list(zip(witness_order, witness_order[1:])), protected)
        else:
            context = scenario_base.copy()
            for ref in scenario['before']:
                if not is_rear(ref):
                    context = Image.alpha_composite(context, load(ref, 'RGBA', (512, 512)))
            if strategy == 'palette-transform':
                witness, result = palette_candidate(context, layers, support, resolved, scenario, load)
            elif strategy == 'facial-hair':
                witness, result = facial_hair_candidate(context, layers, support, resolved, scenario, load, control_only=shaved)
            elif strategy == 'adaptive-eyebrows':
                witness, result = eyebrow_candidate(context, layers, support, resolved, scenario, load)
            else:
                witness, result = compose(context, layers, support, strategy)
            for ref in scenario['after']:
                if is_rear(ref):
                    continue
                overlay = load(ref, 'RGBA', (512, 512))
                witness = Image.alpha_composite(witness, overlay)
                result = Image.alpha_composite(result, overlay)
        forbidden = support.point(lambda x: 255 if x == 0 else 0)
        if any(ImageChops.multiply(ch, forbidden).getbbox() for ch in ImageChops.difference(witness, result).split()):
            raise CompositionError('RGBA difference outside support')
        if shaved:
            if witness.tobytes() != result.tobytes():
                raise CompositionError('Shaved control differs from witness')
            controls.append((sid, witness))
            continue
        if witness.tobytes() == result.tobytes():
            raise CompositionError('Candidate not visible in scenario')
        results.append((sid, witness, result))
    if not results:
        raise CompositionError('Candidate production requires at least one visible candidate')
    if len({w.tobytes() for _, w, _ in results}) != len(results):
        raise CompositionError('Scenario witnesses must be distinct')
    for path, digest in hashes.items():
        if hashlib.sha256(_blob(root, commit, path)).hexdigest() != digest:
            raise CompositionError('Committed source changed')
    sheet = contact_sheet([r for _, _, r in results], len(results))
    output.parent.mkdir(parents=True, exist_ok=True)
    # Stage all files before claiming the destination; never overwrite existing evidence.
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        stage = Path(tmp)
        for sid, witness, result in results:
            witness.save(stage / f'{sid}-witness.png')
            result.save(stage / f'{sid}-candidate.png')
        for sid, witness in controls:
            witness.save(stage / f'{sid}-shaved-control.png')
        sheet.save(stage / 'assemblages.png')
        write_resolved(resolved, stage / 'manifest.resolved.json')
        isolated = Image.new('RGBA', (512, 512))
        for layer in layers:
            isolated = Image.alpha_composite(isolated, layer)
        isolated.save(stage / 'component.png')
        evidence = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(stage.iterdir())}
        rule_statuses, rule_path, rule_digest = write_rule_evidence(stage, resolved, hashes, evidence, len(results), len(controls))
        evidence[rule_path] = rule_digest
        audit = {'sourceCommit': commit, 'inputHashes': hashes, 'outputHashes': evidence,
                 'scenarioCount': len(results), 'shavedControlCount': len(controls), 'outsideSupport': 'PASS', 'artisticStatus': 'PENDING_HUMAN',
                 'matrix': matrix_status, 'ruleStatuses': rule_statuses}
        (stage / 'composition-evidence.json').write_text(json.dumps(audit, sort_keys=True, indent=2)+'\n', encoding='utf-8')
        summary = summarize(stage, resolved, audit)
        summary['component']['preview'] = {'path': 'component.png', 'sha256': evidence['component.png']}
        summary['blockedChecks'].remove('isolated component preview pending')
        (stage / 'audit-summary.json').write_text(json.dumps(summary, sort_keys=True, indent=2)+'\n', encoding='utf-8')
        output.mkdir()
        try:
            for path in stage.iterdir():
                shutil.move(str(path), str(output / path.name))
        except Exception:
            shutil.rmtree(output)
            raise
    return output


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    p = commands.add_parser('produce')
    p.add_argument('--root', default='.')
    p.add_argument('--commit', required=True)
    p.add_argument('--manifest', required=True)
    p.add_argument('--catalogue', required=True)
    p.add_argument('--output', required=True)
    elf = commands.add_parser('produce-elf', help='Exploratory full-face elf male candidate')
    elf.add_argument('--root', default='.')
    elf.add_argument('--commit', required=True)
    elf.add_argument('--selection', required=True, help='JSON object with five component IDs')
    elf.add_argument('--colors', default='{}', help='JSON object with explicit RGB palette values')
    elf.add_argument('--skin', default='C00', choices=['C00','C01','C02','C03','C04','C05'])
    elf.add_argument('--output', required=True)
    args = parser.parse_args(argv)
    try:
        if args.command == 'produce-elf':
            from .elf_male import CAT, render
            from .resolver import _json_blob, _git
            if not re.fullmatch(r'[a-f0-9]{40}', args.commit) or _git(args.root,'rev-parse',args.commit+'^{commit}').decode().strip()!=args.commit:
                raise ValueError('Exact commit required')
            cat = _json_blob(args.root,args.commit,CAT)
            image = render(args.root,args.commit,cat,json.loads(args.selection),json.loads(args.colors),skin=args.skin)
            with Path(args.output).open('xb') as handle:
                image.save(handle,format='PNG')
            return 0
        produce(args.root, args.commit, read_json(args.manifest), args.catalogue, args.output)
    except (ValueError, OSError, KeyError, TypeError) as exc:
        parser.exit(1, f'Production rejected: {exc}\n')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
