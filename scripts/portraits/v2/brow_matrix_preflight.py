"""Measure real eyebrow/gaze overlap without inventing anatomical anchors."""
import argparse
import hashlib
import io
import json
from pathlib import Path
from PIL import Image, ImageChops
from .resolver import _blob
from .geometry_inventory import BASE, ORIGINAL_SHA

def run(root,commit,out):
    out=Path(out)
    out.mkdir(parents=True,exist_ok=False)
    hashes={}
    def load(path,size=(512,512)):
        data=_blob(root,commit,path)
        hashes[path]=hashlib.sha256(data).hexdigest()
        with Image.open(io.BytesIO(data)) as im:
            if im.format!='PNG' or im.mode!='RGBA' or im.size!=size:
                raise ValueError('Invalid PNG: '+path)
            return im.copy()
    source=BASE+'base/human-male-base-original.png'
    base=load(source,(1254,1254))
    if hashes[source]!=ORIGINAL_SHA:
        raise ValueError('Original template SHA mismatch')
    base=base.resize((512,512),Image.Resampling.LANCZOS)
    eyes={f'E{i:02}':load(BASE+f'parts/eyes/E{i:02}-layer.png') for i in range(1,12)}
    brows={f'S{i:02}':load(BASE+f'parts/eyebrows/S{i:02}-layer.png') for i in range(1,11)}
    rows=[]
    for brow,layer in brows.items():
        for gaze,eye in eyes.items():
            opaque=eye.getchannel('A').point([0]*255+[255])
            overlap=ImageChops.multiply(layer.getchannel('A'),opaque)
            count=sum(overlap.histogram()[1:])
            witness=Image.alpha_composite(base,eye)
            result=Image.alpha_composite(witness,layer)
            target=out/f'{gaze}-{brow}.png'
            result.save(target)
            rows.append(dict(gaze=gaze,brow=brow,opaqueEyeOverlapPixels=count,
                             unadaptedStatus='FAIL' if count else 'PASS',
                             adaptationStatus='BLOCKED',
                             reason='Gaze-specific semantic anchors not validated',
                             output=target.name,sha256=hashlib.sha256(target.read_bytes()).hexdigest()))
    for path,digest in hashes.items():
        if hashlib.sha256(_blob(root,commit,path)).hexdigest()!=digest:
            raise ValueError('Committed source changed: '+path)
    report=dict(sourceCommit=commit,scope='Unadapted exploratory overlap diagnostic, not adaptive compatibility',
                plannedCases=110,executedDiagnostics=len(rows),
                overlapCases=sum(r['opaqueEyeOverlapPixels']>0 for r in rows),
                adaptationStatus='BLOCKED',inputHashes=hashes,cases=rows)
    (out/'matrix.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
    print('BROW_PREFLIGHT',json.dumps({k:v for k,v in report.items() if k not in ('cases','inputHashes')}))
    return report

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',default='.')
    parser.add_argument('--commit',required=True)
    parser.add_argument('--output',required=True)
    args=parser.parse_args()
    run(args.root,args.commit,args.output)

if __name__=='__main__': main()
