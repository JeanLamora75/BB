"""Exploratory real-PNG compatibility matrix; no implied homologation."""
import argparse
import hashlib
import io
import json
from pathlib import Path
from PIL import Image, ImageChops
from .resolver import _blob, _json_blob
from .geometry_inventory import inventory
from .hair import compose_facial_hair

BASE='assets/portraits/species/human/male/'
MONO=('P06-v2','P07-v2','P08-v2','P09-v1','P10-v6','P11-v1')
MULTI=('P12-v1','P13-v1')
BEARDS={'P01':'P01-python/P01-layer.png','P02':'P02/P02-layer.png',
        'P03':'P03-v2/P03-v2-layer.png','P04':'P04/P04-layer.png','P05':'P05/P05-layer.png'}
SIZE=(512,512)

def binary(mask):
    return mask.point([0]+[255]*255)

def delta(a,b):
    d=Image.new('L',SIZE)
    for channel in ImageChops.difference(a,b).split():
        d=ImageChops.lighter(d,channel)
    return d

def run(root,commit,out,*,repair_candidates=False, derive_variants=False):
    out=Path(out)
    out.mkdir(parents=True,exist_ok=False)
    geometry=inventory(root,commit)
    hashes={}
    def load(path,mode,size=SIZE,expected=None):
        data=_blob(root,commit,path)
        h=hashlib.sha256(data).hexdigest()
        if expected is not None and h!=expected:
            raise ValueError('Pinned input hash mismatch: '+path)
        hashes[path]=h
        with Image.open(io.BytesIO(data)) as im:
            if im.format!='PNG' or im.mode!=mode or im.size!=size:
                raise ValueError('Invalid PNG: '+path)
            return im.copy()
    def config(path):
        data=_blob(root,commit,path)
        hashes[path]=hashlib.sha256(data).hexdigest()
        cfg=_json_blob(root,commit,path)
        if cfg['base']!=geometry['source']['path'] or cfg['base_sha256']!=geometry['source']['sha256']:
            raise ValueError('Preset template mismatch')
        return cfg
    mono={name:config('scripts/portraits/production-manifests/'+name+'.json') for name in MONO}
    multi={name:config('scripts/portraits/pilosity/'+name+'-preset.json') for name in MULTI}
    contexts={f['id']:f for f in mono['P06-v2']['faces']}
    source=geometry['source']
    base=load(source['path'],'RGBA',(1254,1254),source['sha256']).resize(SIZE,Image.Resampling.LANCZOS)
    rows=[]
    mouthDiagnostics={}
    repairs={}
    for mouth_id,mouth_refs in sorted(geometry['mouths'].items()):
        # Six new mouths use one explicitly fixed context, not a fictional historical face.
        f=contexts.get(mouth_id,contexts['B01'])
        context=base.copy()
        for key in ('eyes','eyebrows','nose'):
            context.alpha_composite(load(f[key],'RGBA'))
        hair=load(f['hair'],'RGBA')
        nose=load(f['nose_protection'],'L')
        inputs={k:load(v['path'],v['mode'],expected=v['sha256']) for k,v in mouth_refs.items()}
        args=(context,inputs['mouth'],inputs['essential'],inputs['opening'])
        opening=binary(inputs['opening'])
        outside=ImageChops.multiply(opening,ImageChops.invert(binary(inputs['essential'])))
        nonopaque_essential=ImageChops.subtract(opening,inputs['essential'])
        nonopaque_mouth=ImageChops.subtract(opening,inputs['mouth'].getchannel('A'))
        diagnostic=dict(openingPixels=opening.histogram()[255],
                        outsideEssentialPixels=sum(outside.histogram()[1:]),
                        nonopaqueEssentialPixels=sum(nonopaque_essential.histogram()[1:]),
                        nonopaqueMouthPixels=sum(nonopaque_mouth.histogram()[1:]),
                        resourcePaths={k:v['path'] for k,v in mouth_refs.items()},
                        resourceHashes={k:v['sha256'] for k,v in mouth_refs.items()})
        mouthDiagnostics[mouth_id]=diagnostic
        if repair_candidates and diagnostic['nonopaqueMouthPixels']:
            from .mouth_repair import repair
            try:
                fixed,count=repair(inputs['mouth'],inputs['essential'],inputs['opening'])
                target=out/f'{mouth_id}-opacity-candidate.png'
                fixed.save(target)
                repairs[mouth_id]=dict(status='CANDIDATE',changedAlphaPixels=count,
                    path=target.name,sha256=hashlib.sha256(target.read_bytes()).hexdigest())
                args=(context,fixed,inputs['essential'],inputs['opening'])
            except ValueError as exc:
                repairs[mouth_id]=dict(status='BLOCKED',reason=str(exc))
        for state in ['shaved']+[f'P{i:02}' for i in range(1,14)]:
            row=dict(mouth=mouth_id,state=state,contextFace=f['id'],status='NOT_RUN',
                     artisticStatus='PENDING_HUMAN',compatibilityStatus='BLOCKED')
            slots={}
            try:
                if state in BEARDS:
                    slots['beard']=load(BASE+'parts/facial-hair/candidates/'+BEARDS[state],'RGBA')
                    row['slotPaths']={'beard':BASE+'parts/facial-hair/candidates/'+BEARDS[state]}
                elif state!='shaved':
                    name=next(n for n in MONO+MULTI if n.startswith(state+'-'))
                    cfg=(mono|multi)[name]
                    face=next((x for x in cfg['faces'] if x['id']==mouth_id),None)
                    derived=face is None
                    if derived:
                        if not derive_variants:
                            row.update(status='BLOCKED',reason='No historical mouth-specific variant',revision=name)
                            rows.append(row)
                            continue
                        # Explicit donor: same B01 context for the six new mouths.
                        face=next(x for x in cfg['faces'] if x['id']=='B01')
                        row.update(variantStatus='EXPLORATORY_DERIVED',donorMouth='B01')
                    if not derived and any(face[k]!=mouth_refs[k]['path'] for k in ('mouth','essential','opening','clearance')):
                        raise ValueError('Mouth revision differs from historical preset')
                    refs=face['slots'] if name in multi else {cfg['slot']:{'layer':face['component'],'color_mask':face['color_mask']}}
                    row.update(revision=name,slotPaths={k:v['layer'] for k,v in refs.items()})
                    for k,v in refs.items():
                        slots[k]=load(v['layer'],'RGBA')
                        color=load(v['color_mask'],'L')
                        if ImageChops.subtract(color,slots[k].getchannel('A')).getbbox():
                            raise ValueError('Color mask outside slot alpha')
                if any(diagnostic[k] for k in ('outsideEssentialPixels','nonopaqueEssentialPixels','nonopaqueMouthPixels')) and repairs.get(mouth_id,{}).get('status')!='CANDIDATE':
                    row.update(status='FAIL',failureClass='MOUTH_RESOURCE_CONTRACT',
                               reason='Opening must be opaque and inside essential mask')
                    rows.append(row)
                    continue
                row['mouthRepair']=repairs.get(mouth_id)
                if row.get('variantStatus')=='EXPLORATORY_DERIVED':
                    from .facial_hair_derivation import derive
                    derived_refs={}
                    for slot,im in slots.items():
                        adapted=derive(im,inputs['opening'],nose,inputs['clearance'])
                        target=out/f'{mouth_id}-{state}-{slot}-derived.png'
                        adapted.save(target)
                        derived_refs[slot]=dict(path=target.name,sha256=hashlib.sha256(target.read_bytes()).hexdigest())
                        slots[slot]=adapted
                    row['derivedSlots']=derived_refs
                witness=compose_facial_hair(*args,{},nose,{})
                result=compose_facial_hair(*args,slots,nose,{k:inputs['clearance'] for k in slots})
                witness.alpha_composite(hair)
                result.alpha_composite(hair)
                support=Image.new('L',SIZE)
                for im in slots.values():
                    support=ImageChops.lighter(support,binary(im.getchannel('A')))
                protected=ImageChops.lighter(binary(inputs['opening']),binary(nose))
                d=delta(witness,result)
                outside=ImageChops.multiply(d,ImageChops.invert(support))
                protected_delta=ImageChops.multiply(d,protected)
                row.update(changedPixels=sum(d.histogram()[1:]),outsideChanged=sum(outside.histogram()[1:]),
                           protectedChanged=sum(protected_delta.histogram()[1:]))
                if outside.getbbox() or protected_delta.getbbox() or (slots and not d.getbbox()):
                    raise ValueError('Locality, protection or visibility check failed')
                if slots:
                    for slot in slots:
                        other={k:v for k,v in slots.items() if k!=slot}
                        without=compose_facial_hair(*args,other,nose,{k:inputs['clearance'] for k in other})
                        without.alpha_composite(hair)
                        if not delta(result,without).getbbox():
                            raise ValueError('Invisible independent slot: '+slot)
                target=out/f'{mouth_id}-{state}.png'
                result.save(target)
                row.update(status='PASS',output=target.name,sha256=hashlib.sha256(target.read_bytes()).hexdigest())
            except (ValueError,KeyError,OSError,AssertionError) as exc:
                row.update(status='FAIL',reason=str(exc))
            rows.append(row)
    if len(rows)!=140 or len({(r['mouth'],r['state']) for r in rows})!=140:
        raise ValueError('Incomplete real matrix accounting')
    for path,digest in hashes.items():
        if hashlib.sha256(_blob(root,commit,path)).hexdigest()!=digest:
            raise ValueError('Committed source changed: '+path)
    counts={status:sum(r['status']==status for r in rows) for status in ('PASS','FAIL','BLOCKED','NOT_RUN')}
    report=dict(sourceCommit=commit,scope='Exploratory V2 real PNG facial hair matrix',
                plannedCases=140,counts=counts,compatibilityStatus='BLOCKED',
                inputHashes=hashes,mouthDiagnostics=mouthDiagnostics,mouthRepairs=repairs,cases=rows)
    (out/'matrix.json').write_text(json.dumps(report,indent=2,sort_keys=True)+'\n')
    print(json.dumps(counts,sort_keys=True))
    for mouth_id,diagnostic in mouthDiagnostics.items():
        print('MOUTH_DIAGNOSTIC',mouth_id,json.dumps(diagnostic,sort_keys=True))
    for row in rows:
        if row['status']=='FAIL': print(row['mouth'],row['state'],row['reason'])
    return report

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',default='.')
    parser.add_argument('--commit',required=True)
    parser.add_argument('--output',required=True)
    parser.add_argument('--repair-candidates',action='store_true')
    parser.add_argument('--derive-variants',action='store_true')
    args=parser.parse_args()
    report=run(args.root,args.commit,args.output,repair_candidates=args.repair_candidates,derive_variants=args.derive_variants)
    if report['counts']['FAIL']:
        raise SystemExit(1)

if __name__=='__main__': main()
