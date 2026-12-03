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
    "B01": {
        "B01-witness.png": [
            "SC01-B01-reference.png",
            "73bc633b6e0b2958680c0719420ff027187f4a3cf2f639d68a41f7e716108216"
        ],
        "B01-candidate.png": [
            "SC01-B01.png",
            "6c7a392911839564235a9499f55bb52263ba660d50f5d0a3c0d5b9274986fead"
        ]
    },
    "B03": {
        "B03-witness.png": [
            "SC01-B03-reference.png",
            "4337b68e8f9242e48afadc41c9869fa0d64a4c419e021f58e3bf4d3c4b616d91"
        ],
        "B03-candidate.png": [
            "SC01-B03.png",
            "0ea9b3e00b9fb88ec8181d388bebb2c3d8ef0cacf02b82e3e96118a39db5cff2"
        ]
    },
    "B07": {
        "B07-witness.png": [
            "SC01-B07-reference.png",
            "3b78e822b6ec65d1d014e0b5f04221fe52a81cee2e392e655c9a1020a187abfd"
        ],
        "B07-candidate.png": [
            "SC01-B07.png",
            "00d042c08c46900db2b54c57c26ceb36a3024391cdd6d65f567371f80709aa50"
        ]
    },
    "B10": {
        "B10-witness.png": [
            "SC01-B10-reference.png",
            "2139345ae680b2613d0a74c0d5fc34203df04d99135602fff632bb3292f5a848"
        ],
        "B10-candidate.png": [
            "SC01-B10.png",
            "e01eb79e59810fa9b5382853aa51675347cb19371920f08d9df120f00293e29e"
        ]
    }
}
def measure(root,commit,directory,face='B01'):
    directory=Path(directory)
    verify(root,directory,commit)
    rows={}
    for name,(historical,expected_hash) in PAIRS[face].items():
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
    return dict(sourceCommit=commit,scope=f'SC01 {face} exploratory historical comparison',
                comparisonStatus='PASS' if not any(r['changedPixels'] for r in rows.values()) else 'FAIL',
                artisticStatus='PENDING_HUMAN',comparisons=rows)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',default='.')
    for key in ('commit','directory','output'):
        parser.add_argument('--'+key,required=True)
    parser.add_argument('--face', choices=tuple(PAIRS), default='B01')
    args=parser.parse_args()
    result=measure(args.root,args.commit,args.directory,args.face)
    with Path(args.output).open('x',encoding='utf-8') as out:
        json.dump(result,out,indent=2,sort_keys=True)
        out.write('\n')
    print(json.dumps(result,sort_keys=True))
    if result['comparisonStatus']!='PASS':
        raise SystemExit('Historical differences require review')

if __name__=='__main__': main()
