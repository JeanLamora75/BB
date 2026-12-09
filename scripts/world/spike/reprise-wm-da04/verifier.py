"""Verify historical WM-DA04 assets and source blobs, without modifying files."""
from pathlib import Path
import hashlib
import json
import sys
root = Path(__file__).resolve().parents[4]
proof = json.loads(Path(__file__).with_name('preuve.json').read_text(encoding='utf-8'))
failures = 0
for item in proof['files']:
    p = root / item['path']
    if not p.is_file():
        print('MISSING', item['path']); failures += 1; continue
    b = p.read_bytes()
    actual = hashlib.sha256(b).hexdigest()
    ok = actual == item['sha256']
    if 'git_blob_sha1' in item:
        ok = ok and hashlib.sha1(f'blob {len(b)}\0'.encode() + b).hexdigest() == item['git_blob_sha1']
    print('OK' if ok else 'FAIL', item['path'])
    failures += not ok
print(f'{len(proof["files"])-failures}/{len(proof["files"])} verified')
sys.exit(1 if failures else 0)
