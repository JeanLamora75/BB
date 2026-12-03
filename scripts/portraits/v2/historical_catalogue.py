"""Non-destructive staging catalogue for every recovery-manifest resource."""
import argparse
import hashlib
import io
import json
import re
from pathlib import Path
from PIL import Image
from .migration_inventory import inventory
from .resolver import _blob

def classify(row):
    path=row['path']
    status=row['historicalStatus']
    name=Path(path).name
    kind='historical-evidence'
    category=None
    match=re.fullmatch(r'([BENS C][0-9]{2})(?:-v([0-9]+))?-layer\.png',name)
    if '/masks/' in path: kind='mask'
    elif '/base/' in path: kind='template-reference'
    elif '/parts/' in path:
        kind='layer-candidate'
        for part,cat in [('mouths','mouth'),('eyes','eyes'),('noses','nose'),('eyebrows','eyebrows'),('hair','hair-front'),('facial-hair','facial-hair'),('equipment','equipment')]:
            if '/parts/'+part+'/' in path: category=cat; break
    elif path.endswith('.py'): kind='historical-script'
    identifier=match.group(1) if match and kind=='layer-candidate' else None
    revision=int(match.group(2)) if identifier and match.group(2) else None
    return dict(row,resourceKind=kind,categoryHint=category,componentId=identifier,
                explicitFilenameRevision=revision,stagingRevision=1,
                migrationId='recovered-'+hashlib.sha256(path.encode()).hexdigest()[:24],
                historicalArtisticApproval=status=='artistic-validated-user-technical-pending',
                productionStatus='BLOCKED' if kind in ('layer-candidate','mask','template-reference') else 'NOT_APPLICABLE',
                blockers=['Exact semantic anchors, support masks and compatible template binding not certified'] if kind=='layer-candidate' else
                         ['Resource not independently certified for V2'] if kind in ('mask','template-reference') else [])

def build(root,commit):
    original=inventory(root,commit)
    rows=[classify(row) for row in original['records']]
    for row in rows:
        if row['path'].endswith('.png'):
            with Image.open(io.BytesIO(_blob(root,commit,row['path']))) as im:
                im.load()
                if im.format!='PNG': raise ValueError('Invalid historical PNG')
                row['pngMode']=im.mode
                row['pngSize']=list(im.size)
        if row['resourceKind']=='layer-candidate':
            row['candidateMaskReferences']=[dict(path=m['path'],sha256=m['sha256']) for m in rows
                if m['resourceKind']=='mask' and row['componentId'] and
                Path(m['path']).name.startswith(row['componentId']+'-')]
    if len({r['migrationId'] for r in rows})!=len(rows): raise ValueError('Duplicate staged identity')
    return dict(schemaVersion=1,sourceCommit=commit,records=rows,
                stagingStatus='COMPLETE',productionCatalogueStatus='INCOMPLETE',
                protectedCandidates=original['protectedCandidates'])

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',default='.')
    p.add_argument('--commit',required=True)
    p.add_argument('--output',required=True)
    a=p.parse_args()
    result=build(a.root,a.commit)
    Path(a.output).write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
    print('HISTORICAL_STAGING',len(result['records']))
if __name__=='__main__': main()
