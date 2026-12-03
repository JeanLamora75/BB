"""Build a provenance index, not an approved production catalogue."""
import argparse
import hashlib
import json
from pathlib import Path
from .resolver import _blob, _git, _json_blob

MANIFEST='assets/portraits/species/human/male/recovery-manifest.json'

def inventory(root, commit):
    if len(commit)!=40 or _git(root,'rev-parse',commit+'^{commit}').decode().strip()!=commit:
        raise ValueError('Exact commit required')
    source=_json_blob(root,commit,MANIFEST)
    records=[]
    seen=set()
    for row in source['files']:
        path=row['destination']
        if path in seen: raise ValueError('Duplicate destination')
        seen.add(path)
        data=_blob(root,commit,path)
        original=_blob(root,commit,row['source'])
        if data!=original: raise ValueError('Recovery source mismatch: '+path)
        blob=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
        if blob!=row['git_blob_sha'] or len(data)!=row['bytes']:
            raise ValueError('Historical metadata mismatch: '+path)
        suffix=Path(path).suffix.lower()
        records.append(dict(path=path,sourcePath=row['source'],sha256=hashlib.sha256(data).hexdigest(),
                            gitBlobSha=blob,bytes=len(data),historicalStatus=row['status'],
                            kind={'.png':'png-reference','.svg':'historical-svg'}.get(suffix,'historical-other'),
                            productionStatus='NOT_RUN',compatibilityStatus='NOT_RUN'))
    return dict(schemaVersion=1,sourceCommit=commit,sourceManifest=MANIFEST,records=records,
                protectedCandidates={'SC13':'PENDING_HUMAN','T03':'NOT_RUN'},approvalStatus='NOT_RUN')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',default='.')
    parser.add_argument('--commit',required=True)
    parser.add_argument('--output',required=True)
    args=parser.parse_args()
    result=inventory(args.root,args.commit)
    with Path(args.output).open('x',encoding='utf-8') as out:
        json.dump(result,out,indent=2,sort_keys=True)
        out.write('\n')
    print('Verified recovery records:',len(result['records']))

if __name__=='__main__': main()
