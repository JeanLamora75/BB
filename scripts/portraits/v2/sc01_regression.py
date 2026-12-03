"""Compare the exploratory SC01 replay with pinned historical PNG evidence."""
import argparse
import hashlib
import io
import json
from pathlib import Path
from PIL import Image, ImageChops
from .resolver import _blob
from .verify_evidence import verify

REFERENCE='_bmad-output/test-artifacts/portraits/production/SC01-v1/'
PAIRS={
    'B01-witness.png':('SC01-B01-reference.png','73bc633b6e0b2958680c0719420ff027187f4a3cf2f639d68a41f7e716108216'),
    'B01-candidate.png':('SC01-B01.png','6c7a392911839564235a9499f55bb52263ba660d50f5d0a3c0d5b9274986fead'),
}
def measure(root,commit,directory):
    directory=Path(directory)
    verify(root,directory,commit)
    rows={}
    for name,(historical,expected_hash) in PAIRS.items():
        data=_blob(root,commit,REFERENCE+historical)
        if hashlib.sha256(data).hexdigest()!=expected_hash:
            raise ValueError('Historical reference hash mismatch')
        with Image.open(io.BytesIO(data)) as a, Image.open(directory/name) as b:
            if any(im.format!='PNG' or im.mode!='RGBA' or im.size!=(512,512) for im in (a,b)):
                raise ValueError('Expected RGBA PNG 512x512')
            delta=Image.new('L',a.size)
            for channel in ImageChops.difference(a,b).split():
                delta=ImageChops.lighter(delta,channel)
            rows[name]=dict(reference=REFERENCE+historical,referenceSha256=expected_hash,
                            actualSha256=hashlib.sha256((directory/name).read_bytes()).hexdigest(),
                            changedPixels=sum(delta.histogram()[1:]))
    return dict(sourceCommit=commit,scope='SC01 B01 exploratory historical comparison',
                comparisonStatus='PASS' if not any(r['changedPixels'] for r in rows.values()) else 'FAIL',
                artisticStatus='PENDING_HUMAN',comparisons=rows)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',default='.')
    for key in ('commit','directory','output'):
        parser.add_argument('--'+key,required=True)
    args=parser.parse_args()
    result=measure(args.root,args.commit,args.directory)
    with Path(args.output).open('x',encoding='utf-8') as out:
        json.dump(result,out,indent=2,sort_keys=True)
        out.write('\n')
    print(json.dumps(result,sort_keys=True))
    if result['comparisonStatus']!='PASS':
        raise SystemExit('Historical differences require review')

if __name__=='__main__': main()
