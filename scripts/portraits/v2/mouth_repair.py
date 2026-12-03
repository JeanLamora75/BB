"""Derive candidate mouth revisions from explicit historical opening masks."""
import hashlib
import io
import json
from pathlib import Path
from PIL import Image, ImageChops
from .geometry_inventory import inventory
from .resolver import _blob

def repair(mouth,essential,opening):
    if mouth.mode!='RGBA' or mouth.size!=(512,512) or any(m.mode!='L' or m.size!=mouth.size for m in (essential,opening)):
        raise ValueError('Invalid mouth inputs')
    protected=opening.point([0]+[255]*255)
    alpha=mouth.getchannel('A')
    if ImageChops.subtract(protected,essential).getbbox():
        raise ValueError('Opening not inside opaque essential')
    if ImageChops.multiply(protected,alpha.point([255]+[0]*255)).getbbox():
        raise ValueError('Opening includes missing source texture')
    corrected=mouth.copy()
    corrected.putalpha(ImageChops.lighter(alpha,protected))
    if corrected.convert('RGB').tobytes()!=mouth.convert('RGB').tobytes():
        raise AssertionError('RGB changed')
    difference=ImageChops.difference(alpha,corrected.getchannel('A'))
    if ImageChops.multiply(difference,ImageChops.invert(protected)).getbbox():
        raise AssertionError('Alpha changed outside opening')
    return corrected,sum(difference.histogram()[1:])

def run(root,commit,out):
    out=Path(out)
    out.mkdir(parents=True,exist_ok=False)
    data=inventory(root,commit)
    rows=[]
    for ident,refs in sorted(data['mouths'].items()):
        loaded={}
        for key in ('mouth','essential','opening'):
            ref=refs[key]
            raw=_blob(root,commit,ref['path'])
            if hashlib.sha256(raw).hexdigest()!=ref['sha256']:
                raise ValueError('Source hash mismatch')
            with Image.open(io.BytesIO(raw)) as im:
                loaded[key]=im.copy()
        row={'mouth':ident,'inputs':refs,'artisticStatus':'PENDING_HUMAN'}
        try:
            candidate,count=repair(**loaded)
            row['changedAlphaPixels']=count
            if count:
                target=out/(ident+'-opacity-candidate.png')
                candidate.save(target)
                row.update(status='CANDIDATE',output=target.name,sha256=hashlib.sha256(target.read_bytes()).hexdigest())
            else:
                row['status']='UNCHANGED'
        except ValueError as exc:
            row.update(status='BLOCKED',reason=str(exc))
        rows.append(row)
    report=dict(sourceCommit=commit,templateSha256=data['source']['sha256'],cases=rows,
                scope='Alpha-only candidate corrections; no artistic or compatibility approval')
    (out/'repair.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
    print('MOUTH_REPAIR',json.dumps([{k:v for k,v in row.items() if k!='inputs'} for row in rows]))
    return report

def main():
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',default='.')
    parser.add_argument('--commit',required=True)
    parser.add_argument('--output',required=True)
    args=parser.parse_args()
    run(args.root,args.commit,args.output)

if __name__=='__main__': main()
