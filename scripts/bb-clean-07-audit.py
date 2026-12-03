"""Read-only qualification of main; historical archive availability is not certified."""
import hashlib, json, posixpath, re, subprocess, sys, tomllib
from pathlib import Path
from urllib.parse import unquote, urlsplit
ASSET_TREE='bb17ee15d0f5103ee9820297614b40750cdce9c8'
def git(*args):
    return subprocess.check_output(['git',*args])
def blob(ref,path):
    return git('show',ref+':'+path)
def tree(ref,sizes=False):
    entries={}
    for line in git('ls-tree','-r','-z',*(['-l'] if sizes else []),ref).split(b'\0'):
        if not line: continue
        meta,path=line.split(b'\t',1)
        fields=meta.decode().split()
        assert fields[1]=='blob'
        entries[path.decode('utf-8')]=(fields[0],fields[2],int(fields[3]) if sizes else None)
    return entries
def git_blob(data):
    return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
def main(out):
    out=Path(out)
    out.mkdir(parents=True,exist_ok=True)
    head=git('rev-parse','HEAD').decode().strip()
    clean=tree(head,True)
    # Compare protected baseline assets by path and blob; permit new assets.
    baseline=json.loads(blob(head,'scripts/bb-main-assets-baseline.json'))
    assert baseline['tree']==ASSET_TREE and len(baseline['files'])==615
    for path,sha in baseline['files'].items():
        assert path in clean and clean[path][1]==sha, 'Protected asset changed: '+path
    assert git('status','--porcelain','--untracked-files=no')==b''
    volume={'commit':head,'files':len(clean),'bytes':sum(x[2] for x in clean.values()),'uniqueBlobBytes':sum(dict((x[1],x[2]) for x in clean.values()).values())}
    # The compact proof is pinned by migration_inventory and verifies the historical
    # tree hashes and membership, plus actual bytes of every active recovery record.
    # Archived bytes are not asserted available merely because their Git IDs survive.
    from scripts.portraits.v2.migration_inventory import inventory
    provenance=inventory('.',head)
    assert provenance['activeCount']==80 and provenance['archivedCount']==25
    assert len(provenance['records'])==105
    assert all(r['provenanceStatus']=='ACTIVE_BYTES_VERIFIED' and r['sha256']
               for r in provenance['records'] if r['disposition']=='ACTIVE')
    assert all(r['provenanceStatus']=='HISTORICAL_TREE_PROVENANCE_ONLY' and r['sha256'] is None
               for r in provenance['records'] if r['disposition']=='ARCHIVE_ONLY')
    (out/'recovery-provenance.json').write_text(json.dumps(provenance,indent=2,sort_keys=True)+'\n')
    # Verify the committed production resume evidence at HEAD, independently of
    # archive-only history. The full ancestry check belongs to the deep-clone job.
    resumes=[p for p in clean if p.startswith('_bmad-output/test-artifacts/portraits/v2/production/runs/') and p.endswith('/resume.json')]
    assert resumes, 'No production resume state'
    resume_checks=[]
    for path in resumes:
        state=json.loads(blob(head,path))
        assert path==state['evidencePath']+'/resume.json'
        assert state['hashes'] and state['publication']=='VERIFIED'
        historical = path == '_bmad-output/test-artifacts/portraits/v2/production/runs/7846b75f2742b4fe9d0f992cde1a0583e2d22841/BB21-matrix-candidates/resume.json'
        if historical:
            assert clean[path][1]=='609e609f78ebac6026434d06d79b55631bc9bdee', 'Historical resume inventory changed'
            assert len(state['hashes'])==539
        present=[]
        missing_evidence=[]
        for name,digest in state['hashes'].items():
            parts=name.split('/')
            assert all(p not in ('','.','..') for p in parts) and '\\' not in name and ':' not in name
            assert re.fullmatch('[a-f0-9]{64}',digest)
            target=state['evidencePath']+'/'+name
            if target not in clean:
                missing_evidence.append(name)
                continue
            assert hashlib.sha256(blob(head,target)).hexdigest()==digest, 'Evidence hash mismatch: '+target
            present.append(name)
        if historical:
            assert set(present)>=set(["brow-preflight-archive-inventory.json","brow-preflight/matrix.json","hair-matrix-complete-archive-inventory.json","hair-matrix-complete/matrix.json"])
            status='HISTORICAL_PARTIAL' if missing_evidence else 'HEAD_BYTES_VERIFIED'
        else:
            assert not missing_evidence, 'Active resume missing evidence: '+path
            status='HEAD_BYTES_VERIFIED'
        resume_checks.append(dict(path=path,hashes=len(state['hashes']),verified=len(present),
                                  missing=len(missing_evidence),status=status))
    config=tomllib.loads(blob(head,'_bmad/config.toml').decode())
    tomllib.loads(blob(head,'_bmad/custom/config.toml').decode())
    assert config['core']['project_name']=='BB'
    assert config['core']['communication_language']=='French'
    required=['_bmad/README.md','_bmad/config.toml','_bmad/custom/config.toml','AGENTS.md','docs/cadrage.md','docs/references/README.md','.agents/skills/bmad-agent-architect/SKILL.md']
    assert all(p in clean for p in required)
    assert '# Version: 6.12.4' in blob(head,'_bmad/bmm/config.yaml').decode()
    for agent in config.get('agents',{}):
        assert '.agents/skills/'+agent+'/SKILL.md' in clean
    dirs={'/'.join(p.split('/')[:n]) for p in clean for n in range(1,len(p.split('/')))}
    missing=[]
    checked=0
    docs=[p for p in clean if p in ('README.md','AGENTS.md') or (p.startswith(('docs/','_bmad/','_bmad-output/')) and p.endswith('.md'))]
    for path in docs:
        content=blob(head,path).decode('utf-8-sig')
        content=re.sub(r'(?ms)^\s*(\x60{3,}|~{3,}).*?^\s*\1\s*$', '', content)
        for link in re.finditer(r'!?\[[^\]\n]*\]\((<[^>\n]+>|[^\s)]+)(?:\s+["\x27][^\n]*?["\x27])?\)',content):
            dest=link.group(1).strip('<>')
            uri=urlsplit(dest)
            if uri.scheme or uri.netloc or not uri.path: continue
            target=posixpath.normpath(posixpath.join(posixpath.dirname(path),unquote(uri.path))) if not uri.path.startswith('/') else posixpath.normpath(unquote(uri.path).lstrip('/'))
            checked+=1
            if target not in clean and target not in dirs:
                missing.append(dict(document=path,target=target,link=dest))
    result=dict(volume=volume,assetsTree=git('rev-parse',head+':assets').decode().strip(),protectedAssetsVerified=615,archiveAvailability='NOT_VERIFIED',
        activeRecoveryVerified=80,archiveTreeMembershipVerified=25,resumeChecks=resume_checks,bmad=dict(versionDeclared='6.12.4',officialInstallCertified=False,configuredAgents=len(config.get('agents',{}))),
        links=dict(documents=len(docs),relativeLinksChecked=checked,missing=missing),
        limitations=['Historical full backup manifest coverage and restoration are not rerun; archive bytes availability NOT_VERIFIED','Remote links and anchor fragments not tested','Resume ancestry checked separately in full main checkout','No BMAD workflow executed'])
    (out/'global-audit.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    print('GLOBAL AUDIT',json.dumps(dict(volume=volume,activeRecoveryVerified=80,archiveTreeMembershipVerified=25,resumeChecks=len(resume_checks),relativeLinks=checked,missing=missing),ensure_ascii=False))
    if missing: raise SystemExit('Broken relative documentation links: review required')
if __name__=='__main__': main(sys.argv[1])
