"""Inventory geometric requirements without inventing anatomical landmarks."""
import argparse
import hashlib
import json
from pathlib import Path
from .resolver import _blob
from .registry import load_registry_data

REGISTRY='scripts/portraits/v2/registry.json'
PROFILES='_bmad-output/test-artifacts/portraits/v2/production/runs/d3c510898fd18ae62e3813951c0347aa5e8a6c13/BB21-anchor-replay/profiles.json'

def inventory(registry):
    rows=[]
    for category in registry.categories.values():
        names=list(category.required_anchors)
        dynamic=category.composition_strategy=='anchored-overlay'
        status='BLOCKED' if names or dynamic else 'NOT_APPLICABLE'
        rows.append(dict(categoryId=category.category_id,familyId=category.family_id,
                         requiredAnchors=names,componentSpecificAnchorsRequired=dynamic,
                         semanticStatus=status,missingSemanticEvidence=names,
                         reason='No approved semantic landmarks established by geometric replay' if status=='BLOCKED' else 'No explicit anchor requirement in registry; other geometry checks still apply'))
    return rows

def report(root,commit):
    raw=_blob(root,commit,REGISTRY)
    registry=load_registry_data(json.loads(raw))
    raw_profiles=_blob(root,commit,PROFILES)
    profiles=json.loads(raw_profiles)
    if profiles['replayStatus']!='PASS' or profiles['semanticStatus']!='PENDING_HUMAN':
        raise ValueError('Unexpected geometric proof status')
    if set(profiles['gazeProfiles'])!={f'E{i:02}' for i in range(1,12)} or set(profiles['mouthProfiles'])!={f'B{i:02}' for i in range(1,11)}:
        raise ValueError('Incomplete geometry profiles')
    cases=profiles['adaptationProfiles']
    if len(cases)!=110 or {(p['gazeId'],p['browId']) for p in cases}!={(f'E{i:02}',f'S{j:02}') for i in range(1,12) for j in range(1,11)}:
        raise ValueError('Incomplete adaptation profiles')
    if any(p['pixelDifferences']!=0 or p['replayStatus']!='PASS' for p in cases):
        raise ValueError('Failed adaptation proof')
    rows=inventory(registry)
    return dict(sourceCommit=commit,registrySha256=hashlib.sha256(raw).hexdigest(),
                profilesPath=PROFILES,profilesSha256=hashlib.sha256(raw_profiles).hexdigest(),
                families=list(registry.families),categories=rows,
                requiredAnchorIds=sorted({n for r in rows for n in r['requiredAnchors']}),
                geometricReplayStatus='PASS',semanticStatus='PENDING_HUMAN',
                certificationStatus='BLOCKED',scope='Registry requirements and pinned human male candidate replay; not an audit of every resource revision')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',default='.')
    p.add_argument('--commit',required=True)
    p.add_argument('--output',required=True)
    a=p.parse_args()
    r=report(a.root,a.commit)
    Path(a.output).write_text(json.dumps(r,sort_keys=True,indent=2)+'\n')
    print('ANCHOR_INVENTORY',len(r['families']),len(r['categories']),len(r['requiredAnchorIds']))

if __name__=='__main__': main()
