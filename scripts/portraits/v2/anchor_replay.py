"""Versioned geometric candidate profiles, not semantic anatomical homologation."""
import argparse
import hashlib
import io
import json
from pathlib import Path
from PIL import Image, ImageChops
from .resolver import _blob, _json_blob
from .geometry_inventory import inventory, BASE
from .anatomy import validate_geometry
from .eyebrows import rigid, adapt
from .resume import verify_state

PINNED='_bmad-output/test-artifacts/portraits/v2/production/runs/7846b75f2742b4fe9d0f992cde1a0583e2d22841/BB21-matrix-candidates'

def load(root,commit,ref,mode='RGBA',size=(512,512)):
    data=_blob(root,commit,ref['path'])
    if hashlib.sha256(data).hexdigest()!=ref['sha256']:
        raise ValueError('Anchor resource SHA mismatch')
    with Image.open(io.BytesIO(data)) as im:
        if im.format!='PNG' or im.mode!=mode or im.size!=size:
            raise ValueError('Invalid anchor resource PNG')
        return im.copy()

def identity(inv):
    return dict(templateId=inv['templateId'],templateRevision=inv['templateRevision'],
                sourceSha256=inv['source']['sha256'],coordinateSpace='png-512',
                revision=1,bounds=[0,0,512,512],semanticStatus='PENDING_HUMAN')

def midpoint(box):
    if not box: raise ValueError('Missing pixel support')
    return [(box[0]+box[2]-1)/2,(box[1]+box[3]-1)/2]

def split(layer):
    parts=[]
    for a,b in ((0,256),(256,512)):
        part=Image.new('RGBA',(512,512))
        part.paste(layer.crop((a,0,b,512)),(a,0))
        if not part.getchannel('A').getbbox(): raise ValueError('Empty eyebrow half')
        parts.append(part)
    # Reconstruct the exact source by disjoint rectangular copies.
    # Alpha compositing is not a valid equality test for hidden RGB at alpha=0.
    rebuilt=Image.new('RGBA',(512,512))
    rebuilt.paste(parts[0].crop((0,0,256,512)),(0,0))
    rebuilt.paste(parts[1].crop((256,0,512,512)),(256,0))
    if rebuilt.tobytes()!=layer.tobytes():
        raise ValueError('Eyebrow partition changed source pixels')
    return parts

def replay_case(base,eyes,layer,profile,template):
    names=('mechanical-pivot-image-left','mechanical-pivot-image-right')
    validate_geometry(template,profile,names)
    parts=split(layer)
    transforms=[]
    for name,part in zip(names,parts):
        source=profile['sourcePoints'][name]
        if source!=midpoint(part.getchannel('A').getbbox()):
            raise ValueError('Mechanical pivot mismatch')
        target=profile['points'][name]
        shift=[b-a for a,b in zip(source,target)]
        if any(not v.is_integer() if isinstance(v,float) else type(v) is not int for v in shift):
            raise ValueError('Noninteger translation')
        if shift[0]**2+shift[1]**2>144 or shift[1]>0:
            raise ValueError('Translation outside exploratory bound')
        transforms.append((source,target,0))
        moved=rigid(part,source,target,0)
        # Compare every visible RGBA pixel in the translated bounding rectangle.
        if part.crop(part.getchannel('A').getbbox()).tobytes()!=moved.crop(moved.getchannel('A').getbbox()).tobytes():
            raise ValueError('Rigid translation changed source texture')
    return adapt(base,eyes,*parts,*transforms),Image.alpha_composite(*(rigid(p,*t) for p,t in zip(parts,transforms)))

def run(root,commit,out):
    out=Path(out)
    out.mkdir(parents=True,exist_ok=False)
    state=_json_blob(root,commit,PINNED+'/resume.json')
    verify_state(root,state,commit)
    source=state['sourceCommit']
    inv=inventory(root,source)
    template=dict(templateId=inv['templateId'],revision=inv['templateRevision'],source=inv['source'])
    common=identity(inv)
    base=load(root,source,inv['source'],size=(1254,1254)).resize((512,512),Image.Resampling.LANCZOS)
    report=_json_blob(root,commit,PINNED+'/brow-preflight/matrix.json')
    if report['sourceCommit']!=source: raise ValueError('Pinned source mismatch')
    gazes={}
    for key,ref in inv['gazes'].items():
        eye=load(root,source,ref)
        gazes[key]=dict(common,profileId='geometry-'+key,gazeId=key,gazeResource=ref,
                        points={'support-center':midpoint(eye.getchannel('A').getbbox())},
                        resourceRevisionIdentity=ref['sha256'],method='alpha-support-center')
    mouths={}
    for key,refs in inv['mouths'].items():
        essential=load(root,source,refs['essential'],'L')
        for role in ('mouth','opening','clearance'):
            load(root,source,refs[role],'RGBA' if role=='mouth' else 'L')
        mouths[key]=dict(common,profileId='geometry-'+key,mouthId=key,resources=refs,
                         points={'essential-support-center':midpoint(essential.getbbox())},
                         resourceRevisionIdentity=refs['mouth']['sha256'],method='essential-mask-center')
    profiles=[]
    for row in report['cases']:
        gaze,brow=row['gaze'],row['brow']
        eye_ref=inv['gazes'][gaze]
        path=BASE+'parts/eyebrows/'+brow+'-layer.png'
        brow_ref=dict(path=path,sha256=report['inputHashes'][path])
        layer=load(root,source,brow_ref)
        eyes=load(root,source,eye_ref)
        names=('mechanical-pivot-image-left','mechanical-pivot-image-right')
        origins={n:midpoint(p.getchannel('A').getbbox()) for n,p in zip(names,split(layer))}
        points={n:[x+d for x,d in zip(origins[n],shift)] for n,shift in zip(names,row['translations'])}
        profile=dict(common,profileId=gaze+'-'+brow+'-geometry-v1',gazeId=gaze,browId=brow,
                     gazeResource=eye_ref,browResource=brow_ref,sourcePoints=origins,points=points,
                     method='pinned collision-free rigid translation',angles=[0,0])
        result,fixed=replay_case(base,eyes,layer,profile,template)
        for im,key in ((result,'adaptedPortrait'),(fixed,'adaptedLayer')):
            name='brow-preflight/'+row[key]
            old=load(root,commit,dict(path=PINNED+'/'+name,sha256=state['hashes'][name]))
            if im.tobytes()!=old.tobytes():
                raise ValueError('Pinned pixel regression: '+name)
        profile.update(replayStatus='PASS',pixelDifferences=0)
        profiles.append(profile)
    if len(profiles)!=110 or len({p['profileId'] for p in profiles})!=110:
        raise ValueError('Incomplete anchor replay')
    result=dict(sourceCommit=source,evidenceCommit=state['evidenceCommit'],template=common,
                gazeProfiles=gazes,mouthProfiles=mouths,adaptationProfiles=profiles,
                replayStatus='PASS',semanticStatus='PENDING_HUMAN',compatibilityStatus='BLOCKED',
                note='Mechanical pivots and support centers are not semantic anatomical landmarks.')
    (out/'profiles.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n')
    print('ANCHOR_REPLAY',len(gazes),len(mouths),len(profiles),'zero pixel differences')
    return result

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',default='.')
    p.add_argument('--commit',required=True)
    p.add_argument('--output',required=True)
    a=p.parse_args()
    run(a.root,a.commit,a.output)

if __name__=='__main__': main()
