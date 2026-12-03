"""Independently verify and stage pinned exploratory matrix evidence."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
from PIL import Image, ImageChops
from .resolver import _blob
from .archive import create_archive, restore_archive

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def stage(root,source,incoming,dest,temp):
    incoming,dest,temp=map(Path,(incoming,dest,temp))
    dest.mkdir(parents=True,exist_ok=False)
    for folder,count in (('hair-matrix-complete',140),('brow-preflight',110)):
        src=incoming/folder
        report=json.loads((src/'matrix.json').read_text())
        if report['sourceCommit']!=source or report['plannedCases']!=count or len(report['cases'])!=count:
            raise ValueError('Incorrect matrix identity')
        for path,sha in report['inputHashes'].items():
            if hashlib.sha256(_blob(root,source,path)).hexdigest()!=sha:
                raise ValueError('Input hash mismatch: '+path)
        selected={'matrix.json'}
        def check(name,sha):
            if Path(name).name!=name or digest(src/name)!=sha:
                raise ValueError('Output mismatch: '+name)
            with Image.open(src/name) as im:
                if im.format!='PNG' or im.mode!='RGBA' or im.size!=(512,512):
                    raise ValueError('Invalid evidence PNG')
                im.load()
            selected.add(name)
        if folder.startswith('hair'):
            expected={(f'B{i:02}',s) for i in range(1,11) for s in ['shaved']+[f'P{j:02}' for j in range(1,14)]}
            if report['counts']!={'PASS':140,'FAIL':0,'BLOCKED':0,'NOT_RUN':0} or {(r['mouth'],r['state']) for r in report['cases']}!=expected:
                raise ValueError('Incomplete hair matrix')
            for r in report['cases']:
                if r['status']!='PASS' or r['outsideChanged'] or r['protectedChanged'] or (r['state']!='shaved' and not r['changedPixels']):
                    raise ValueError('Hair protection or visibility failure')
                check(r['output'],r['sha256'])
                for ref in r.get('derivedSlots',{}).values():
                    check(ref['path'],ref['sha256'])
            if sum(r.get('variantStatus')=='EXPLORATORY_DERIVED' for r in report['cases'])!=48:
                raise ValueError('Missing derived variants')
            for ref in report['mouthRepairs'].values():
                if ref['status']!='CANDIDATE': raise ValueError('Blocked mouth repair')
                check(ref['path'],ref['sha256'])
        else:
            expected={(f'E{i:02}',f'S{j:02}') for i in range(1,12) for j in range(1,11)}
            if report['candidatePass']!=110 or report['correctedOverlapCases']!=23 or {(r['gaze'],r['brow']) for r in report['cases']}!=expected:
                raise ValueError('Incomplete brow matrix')
            for r in report['cases']:
                if r['candidateStatus']!='PASS' or r['remainingOverlap']!=0:
                    raise ValueError('Brow collision')
                check(r['output'],r['sha256'])
                check(r['adaptedLayer'],r['adaptedLayerSha256'])
                check(r['adaptedPortrait'],r['adaptedPortraitSha256'])
                eye_path=next(p for p in report['inputHashes'] if p.endswith('/'+r['gaze']+'-layer.png'))
                import io
                with Image.open(io.BytesIO(_blob(root,source,eye_path))) as eye, Image.open(src/r['adaptedLayer']) as layer:
                    opaque=eye.getchannel('A').point([0]*255+[255])
                    if ImageChops.multiply(opaque,layer.getchannel('A')).getbbox():
                        raise ValueError('Independent eye collision verification failed')
        target=dest/folder
        target.mkdir()
        for name in sorted(selected):
            shutil.copy2(src/name,target/name)
        # Separate archives per matrix; retain individual files for visual review.
        archive=temp/(folder+'.zip')
        hashes=create_archive(target,archive)
        if restore_archive(archive,temp/(folder+'-restored'))!=hashes:
            raise ValueError('Restoration mismatch')
        (dest/(folder+'-archive-inventory.json')).write_text(json.dumps(hashes,sort_keys=True,indent=2)+'\n')
    inventory={p.relative_to(dest).as_posix():digest(p) for p in dest.rglob('*') if p.is_file()}
    return dict(productionId='BB21-matrix-candidates',sourceCommit=source,evidencePath=dest.as_posix(),
                hashes=inventory,technical='CANDIDATE_COMPOSED',artistic='PENDING_HUMAN',
                compatibility='BLOCKED',publication='PENDING',nextAction='Independent QA and semantic anchor review',
                blockers=['Exploratory derived candidates; no artistic or exhaustive homologation'])

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('source','incoming','dest','temp','state'): p.add_argument('--'+name,required=True)
    a=p.parse_args()
    state=stage('.',a.source,a.incoming,a.dest,a.temp)
    Path(a.state).write_text(json.dumps(state,sort_keys=True,indent=2)+'\n')
    print('Verified matrix evidence files:',len(state['hashes']))

if __name__=='__main__': main()
