"""Migrate proven historical production requests without promoting V2 approvals."""
import argparse
import hashlib
import json
from pathlib import Path
from .resolver import _blob, _json_blob, resolve
from .migration_inventory import inventory

FACES=('B01','B03','B07','B10')
BASE='scripts/portraits/v2/'
APPROVAL='_bmad-output/planning-artifacts/architecture/spike-portraits/scars/LOT-CICATRICES-IMPORT.md'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def references(value):
    if isinstance(value,dict):
        if 'path' in value and 'sha256' in value:
            yield value['path'],value['sha256']
        for child in value.values():
            yield from references(child)
    elif isinstance(value,list):
        for child in value:
            yield from references(child)

def migrate_catalogues(root,commit,out):
    out=Path(out)
    out.mkdir(parents=True,exist_ok=False)
    approval=_blob(root,commit,APPROVAL)
    historical=inventory(root,commit)
    rows=[]
    for face in FACES:
        catpath=BASE+'catalogues/sc01-'+face.lower()+'.json'
        manpath=BASE+'manifests/sc01-'+face.lower()+'.json'
        catalogue=_json_blob(root,commit,catpath)
        manifest=_json_blob(root,commit,manpath)
        resolved=resolve(root,commit,manifest,catpath)
        component=resolved['component']
        if component['status']=='approved' or manifest['mode']!='exploratory':
            raise ValueError('Historical migration cannot promote V2 approval')
        refs={}
        for path,sha in references(catalogue):
            if digest(_blob(root,commit,path))!=sha:
                raise ValueError('Migrated reference SHA mismatch: '+path)
            if path in refs and refs[path]!=sha:
                raise ValueError('Conflicting migrated references')
            refs[path]=sha
        rows.append(dict(face=face,componentId=component['componentId'],
                         revision=component['revision'],cataloguePath=catpath,
                         catalogueSha256=digest(_blob(root,commit,catpath)),
                         manifestPath=manpath,manifestSha256=digest(_blob(root,commit,manpath)),
                         inputHashes=refs,historicalEvidence=dict(path=APPROVAL,sha256=digest(approval),
                         status='HISTORICAL_DOCUMENT_PRESERVED'),productionStatus='CANDIDATE',
                         artisticStatus='PENDING_HUMAN',compatibilityStatus='BLOCKED'))
        (out/('sc01-'+face.lower()+'.json')).write_bytes(_blob(root,commit,catpath))
    result=dict(sourceCommit=commit,entries=rows,historicalInventory=historical,
                scope='Four proven SC01 face variants; remaining historical resources not promoted',
                certificationStatus='INCOMPLETE')
    (out/'migration-index.json').write_text(json.dumps(result,sort_keys=True,indent=2)+'\n')
    print('MIGRATED_CATALOGUES',len(rows))
    return result

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',default='.')
    p.add_argument('--commit',required=True)
    p.add_argument('--output',required=True)
    a=p.parse_args()
    migrate_catalogues(a.root,a.commit,a.output)

if __name__=='__main__': main()
