"""Build a provenance index, not an approved production catalogue."""
import argparse
import hashlib
import json
import re
from pathlib import Path
from .resolver import _blob, _git, _json_blob

MANIFEST='assets/portraits/species/human/male/recovery-manifest.json'
PROOF='scripts/portraits/v2/provenance/recovery-tree-proof.json'
HISTORICAL_COMMIT='41e5d89d67a091d599f5b05fdc5e7394120630c3'
HISTORICAL_TREE='71fcae84342b1e9d96181af1cc498bab557bf4d7'
PROOF_BLOB='f9f5283f7dc467e85662657a643eab52d4f05a38'
MANIFEST_BLOB='22617dce4c5536f92b4117b78b00570359304a62'

def git_hash(kind,data):
    return hashlib.sha1(kind.encode()+b' '+str(len(data)).encode()+b'\0'+data).hexdigest()

def tree_digest(entries):
    names=set()
    payload=[]
    for e in entries:
        name,mode,sha=e['name'],e['mode'],e['sha']
        if not name or '/' in name or '\0' in name or name in ('.','..') or name in names:
            raise ValueError('Invalid historical tree entry')
        names.add(name)
        if mode not in ('040000','100644','100755','120000','160000') or not re.fullmatch('[a-f0-9]{40}',sha):
            raise ValueError('Invalid historical Git object')
        encoded=name.encode('utf-8')
        key=encoded+(b'/' if mode=='040000' else b'')
        payload.append((key,mode.lstrip('0').encode()+b' '+encoded+b'\0'+bytes.fromhex(sha)))
    return git_hash('tree',b''.join(data for _,data in sorted(payload)))

def verify_tree_witness(trees,root_hash):
    if '' not in trees or trees['']['sha']!=root_hash:
        raise ValueError('Historical root mismatch')
    for path,t in trees.items():
        if tree_digest(t['entries'])!=t['sha']:
            raise ValueError('Historical tree digest mismatch: '+path)
        if path:
            parent,_,name=path.rpartition('/')
            if parent not in trees or not any(e==dict(name=name,mode='040000',sha=t['sha']) for e in trees[parent]['entries']):
                raise ValueError('Historical parent link mismatch: '+path)

def verify_member(trees,path,sha):
    parent,_,name=path.rpartition('/')
    if parent not in trees or not any(e['name']==name and e['sha']==sha and e['mode'] in ('100644','100755') for e in trees[parent]['entries']):
        raise ValueError('Historical member mismatch: '+path)

def verify_active(data,row):
    if git_hash('blob',data)!=row['git_blob_sha'] or len(data)!=row['bytes']:
        raise ValueError('Historical metadata mismatch: '+row['destination'])
    return hashlib.sha256(data).hexdigest()

def clean_inventory(root,commit,source,proof):
    if (proof['schemaVersion'],proof['historicalCommit'],proof['historicalRootTree'],proof['manifestGitBlob'])!=(1,HISTORICAL_COMMIT,HISTORICAL_TREE,MANIFEST_BLOB):
        raise ValueError('Unexpected provenance anchor')
    trees=proof['trees']
    verify_tree_witness(trees,HISTORICAL_TREE)
    index={r['destination']:r for r in proof['records']}
    if len(index)!=len(proof['records']) or len(index)!=len(source['files']):
        raise ValueError('Incomplete provenance inventory')
    result=[]
    seen=set()
    for row in source['files']:
        path=row['destination']
        if path in seen or path not in index:
            raise ValueError('Duplicate or missing destination')
        seen.add(path)
        record=index[path]
        sha=row['git_blob_sha']
        if (record['source'],record['gitBlobSha'],record['bytes'])!=(row['source'],sha,row['bytes']):
            raise ValueError('Provenance record mismatch: '+path)
        verify_member(trees,row['source'],sha)
        verify_member(trees,path,sha)
        if record['disposition']=='ACTIVE':
            data=_blob(root,commit,path)
            digest=verify_active(data,row)
            if _git(root,'ls-tree',commit,'--',row['source']).strip():
                if _blob(root,commit,row['source'])!=data:
                    raise ValueError('Recovery source mismatch: '+path)
            status='ACTIVE_BYTES_VERIFIED'
        elif record['disposition']=='ARCHIVE_ONLY':
            if _git(root,'ls-tree',commit,'--',path).strip():
                raise ValueError('Archived destination unexpectedly active: '+path)
            digest=None
            status='HISTORICAL_TREE_PROVENANCE_ONLY'
        else:
            raise ValueError('Unknown provenance disposition')
        suffix=Path(path).suffix.lower()
        result.append(dict(path=path,sourcePath=row['source'],sha256=digest,gitBlobSha=sha,
            bytes=row['bytes'],historicalStatus=row['status'],disposition=record['disposition'],
            provenanceStatus=status,kind={'.png':'png-reference','.svg':'historical-svg'}.get(suffix,'historical-other'),
            productionStatus='NOT_RUN',compatibilityStatus='NOT_RUN'))
    return result

def inventory(root, commit):
    if len(commit)!=40 or _git(root,'rev-parse',commit+'^{commit}').decode().strip()!=commit:
        raise ValueError('Exact commit required')
    source=_json_blob(root,commit,MANIFEST)
    if _git(root,'ls-tree',commit,'--',PROOF).strip():
        if git_hash('blob',_blob(root,commit,MANIFEST))!=MANIFEST_BLOB:
            raise ValueError('Recovery manifest identity mismatch')
        data=_blob(root,commit,PROOF)
        if git_hash('blob',data)!=PROOF_BLOB:
            raise ValueError('Provenance witness identity mismatch')
        records=clean_inventory(root,commit,source,json.loads(data))
        return dict(schemaVersion=1,sourceCommit=commit,sourceManifest=MANIFEST,records=records,
                    historicalCommit=HISTORICAL_COMMIT,historicalRootTree=HISTORICAL_TREE,
                    activeCount=sum(r['disposition']=='ACTIVE' for r in records),
                    archivedCount=sum(r['disposition']=='ARCHIVE_ONLY' for r in records),
                    protectedCandidates={'SC13':'PENDING_HUMAN','T03':'NOT_RUN'},approvalStatus='NOT_RUN')
    # Historical branches retain the original strict source-byte comparison.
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
