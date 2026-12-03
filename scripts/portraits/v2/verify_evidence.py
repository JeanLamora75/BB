"""Verify a candidate evidence bundle before durable publication."""
import hashlib
from pathlib import Path
import tempfile
from PIL import Image
from .contracts import validate
from .contracts import read_json
from .matrix import RULES, rule_report
from .resolver import _blob

def digest(data):
    return hashlib.sha256(data).hexdigest()

def verify(root, directory, source, *, expected_manifest=None, expected_catalogue=None):
    directory=Path(directory)
    manifest=read_json(directory/'manifest.resolved.json')
    audit=read_json(directory/'composition-evidence.json')
    proof=read_json(directory/'technical-rule-evidence.json')
    if any(item['sourceCommit']!=source for item in (manifest,audit,proof)):
        raise ValueError('Evidence source mismatch')
    inventory=audit['outputHashes']
    required={'manifest.resolved.json','technical-rule-evidence.json','assemblages.png','component.png'}
    if not required<=inventory.keys():
        raise ValueError('Missing required evidence')
    expected=set(inventory)|{'composition-evidence.json','audit-summary.json'}
    if {p.name for p in directory.iterdir()}!=expected:
        raise ValueError('Unexpected or missing evidence file')
    for path in directory.iterdir():
        if path.is_symlink() or not path.is_file():
            raise ValueError('Nonregular evidence file: '+path.name)
    for name,sha in inventory.items():
        path=directory/name
        if Path(name).name!=name or path.is_symlink() or not path.is_file() or digest(path.read_bytes())!=sha:
            raise ValueError('Evidence hash mismatch: '+name)
    if proof['outputHashes']!={k:v for k,v in inventory.items() if k!='technical-rule-evidence.json'}:
        raise ValueError('Inconsistent proof inventory')
    if proof['inputHashes']!=audit['inputHashes']:
        raise ValueError('Inconsistent input inventory')
    for name,sha in audit['inputHashes'].items():
        if digest(_blob(root,source,name))!=sha:
            raise ValueError('Committed input mismatch: '+name)
    for key in ('componentId','componentRevision'):
        if proof[key]!=manifest[key]:
            raise ValueError('Candidate identity mismatch')
    source_ref=manifest['template']['source']
    if audit['inputHashes'].get(source_ref['path'])!=source_ref['sha256']:
        raise ValueError('Missing committed template evidence')
    if proof['sourceSha256']!=source_ref['sha256']:
        raise ValueError('Template identity mismatch')
    checks=audit['ruleStatuses']
    if set(checks)!=set(RULES):
        raise ValueError('Incomplete rule report')
    rule_report(checks)
    allowed={'BB-GFX-03','BB-GFX-10','BB-GFX-13','BB-GFX-17','BB-GFX-35'}
    strategy=manifest['component']['compositionStrategy']
    if strategy=='facial-hair': allowed.add('BB-GFX-34')
    if strategy=='adaptive-eyebrows': allowed.add('BB-GFX-41')
    passes={k for k,v in checks.items() if v['status']=='PASS'}
    if passes!=allowed:
        raise ValueError('Unexpected rule certification')
    for rule in passes:
        c=checks[rule]
        if c.get('evidencePath')!='technical-rule-evidence.json' or c.get('evidenceSha256')!=inventory['technical-rule-evidence.json'] or not c.get('scope'):
            raise ValueError('Unbound rule proof')
    if audit['artisticStatus']!='PENDING_HUMAN' or proof['checks']['artisticApproval'] is not False or proof['checks']['remotePublicationVerified'] is not False:
        raise ValueError('Premature approval')
    if any(checks[r]['status']!='BLOCKED' for r in ('BB-GFX-45','BB-GFX-46')):
        raise ValueError('Premature publication certification')
    # Rebuild from the immutable catalogue, not the bundle's resolved profiles.
    from .cli import produce
    manifest_keys=('schemaVersion','productionId','componentId','componentRevision',
                   'templateId','templateRevision','mode','scenarioProfileId',
                   'compatibilityProfileId','outputProfile','publicationPolicy')
    request={key:manifest[key] for key in manifest_keys if key in manifest}
    validate('production-manifest',request)
    catalogue=manifest['cataloguePath']
    if expected_manifest is not None and request!=expected_manifest:
        raise ValueError('Evidence request does not match trusted manifest')
    if expected_catalogue is not None and catalogue!=expected_catalogue:
        raise ValueError('Evidence catalogue does not match trusted catalogue')
    with tempfile.TemporaryDirectory() as tmp:
        rebuilt=Path(tmp)/'recomputed'
        produce(root,source,request,catalogue,rebuilt)
        if {p.name for p in rebuilt.iterdir()}!=expected:
            raise ValueError('Recomposition inventory mismatch')
        for path in directory.iterdir():
            other=rebuilt/path.name
            if path.suffix=='.png':
                with Image.open(path) as a, Image.open(other) as b:
                    if a.format!=b.format or a.mode!=b.mode or a.size!=b.size or a.tobytes()!=b.tobytes():
                        raise ValueError('Recomposition pixel mismatch: '+path.name)
            elif read_json(path)!=read_json(other):
                raise ValueError('Recomposition report mismatch: '+path.name)
    return audit
