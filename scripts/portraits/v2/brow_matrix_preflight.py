"""Measure real eyebrow/gaze overlap without inventing anatomical anchors."""
import argparse
import hashlib
import io
import json
from pathlib import Path
from PIL import Image, ImageChops
from .resolver import _blob
from .geometry_inventory import BASE, ORIGINAL_SHA

def translate(layer,dx,dy):
    box=layer.getchannel('A').getbbox()
    if not box or box[0]+dx<0 or box[1]+dy<0 or box[2]+dx>512 or box[3]+dy>512:
        raise ValueError('Translation clips eyebrow')
    result=Image.new('RGBA',(512,512))
    result.paste(layer,(dx,dy))
    return result

def adapt_minimal(layer,eye,max_shift=12):
    opaque=eye.getchannel('A').point([0]*255+[255])
    parts=[]
    for x0,x1 in ((0,256),(256,512)):
        part=Image.new('RGBA',(512,512))
        part.paste(layer.crop((x0,0,x1,512)),(x0,0))
        if not part.getchannel('A').getbbox():
            raise ValueError('Missing eyebrow half')
        parts.append(part)
    offsets=sorted(((dx,dy) for dx in range(-max_shift,max_shift+1) for dy in range(-max_shift,1)
                    if dx*dx+dy*dy<=max_shift*max_shift),
                   key=lambda p:(p[0]**2+p[1]**2,abs(p[0]),p[1],p[0]))
    shifted=[]
    transforms=[]
    for part in parts:
        for dx,dy in offsets:
            try: candidate=translate(part,dx,dy)
            except ValueError: continue
            if ImageChops.multiply(candidate.getchannel('A'),opaque).getbbox(): continue
            if shifted and ImageChops.multiply(candidate.getchannel('A'),shifted[0].getchannel('A')).getbbox(): continue
            shifted.append(candidate)
            transforms.append([dx,dy])
            break
        else: raise ValueError('No collision-free rigid translation within bound')
    return Image.alpha_composite(*shifted),transforms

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
            row=dict(gaze=gaze,brow=brow,opaqueEyeOverlapPixels=count,
                             unadaptedStatus='FAIL' if count else 'PASS',
                             adaptationStatus='BLOCKED',
                             reason='Gaze-specific semantic anchors not validated',
                             output=target.name,sha256=hashlib.sha256(target.read_bytes()).hexdigest())
            try:
                fixed,transforms=adapt_minimal(layer,eye)
                if ImageChops.multiply(fixed.getchannel('A'),opaque).getbbox():
                    raise ValueError('Residual collision')
                composed=Image.alpha_composite(witness,fixed)
                if any(ImageChops.multiply(ch,opaque).getbbox() for ch in ImageChops.difference(witness,composed).split()):
                    raise ValueError('Protected eye changed')
                target=out/f'{gaze}-{brow}-adapted-layer.png'
                fixed.save(target)
                portrait=out/f'{gaze}-{brow}-adapted.png'
                composed.save(portrait)
                row.update(candidateStatus='PASS',translations=transforms,remainingOverlap=0,
                           adaptedLayer=target.name,adaptedLayerSha256=hashlib.sha256(target.read_bytes()).hexdigest(),
                           adaptedPortrait=portrait.name,adaptedPortraitSha256=hashlib.sha256(portrait.read_bytes()).hexdigest())
            except ValueError as exc:
                row.update(candidateStatus='FAIL',candidateReason=str(exc))
            rows.append(row)
    for path,digest in hashes.items():
        if hashlib.sha256(_blob(root,commit,path)).hexdigest()!=digest:
            raise ValueError('Committed source changed: '+path)
    report=dict(sourceCommit=commit,scope='Unadapted exploratory overlap diagnostic, not adaptive compatibility',
                plannedCases=110,executedDiagnostics=len(rows),
                overlapCases=sum(r['opaqueEyeOverlapPixels']>0 for r in rows),
                candidatePass=sum(r['candidateStatus']=='PASS' for r in rows),
                correctedOverlapCases=sum(r['opaqueEyeOverlapPixels']>0 and r['candidateStatus']=='PASS' for r in rows),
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
