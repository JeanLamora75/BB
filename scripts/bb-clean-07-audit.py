"""Read-only qualification of a pinned clean checkout and its logical backup."""
import csv, hashlib, io, json, posixpath, re, subprocess, sys, tomllib
from pathlib import Path
from urllib.parse import unquote, urlsplit
BACKUP='52d8d495027285c50dd9329b6196305781c5461f'
ANCHOR='ca665744002c77171a60a9339da0b3f4846883d9'
GRAPH='41e5d89d67a091d599f5b05fdc5e7394120630c3'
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
    assert git('rev-parse',head+':assets').decode().strip()==ASSET_TREE
    assert git('status','--porcelain','--untracked-files=no')==b''
    volume={'commit':head,'files':len(clean),'bytes':sum(x[2] for x in clean.values()),'uniqueBlobBytes':sum(dict((x[1],x[2]) for x in clean.values()).values())}
    assert git('rev-parse','refs/remotes/origin/backup/bb-clean-2026-12-03').decode().strip()==BACKUP
    assert git('cat-file','-p',BACKUP).decode().split('\n\n',1)[0].splitlines().count('parent '+ANCHOR)==1
    sources=json.loads(blob(BACKUP,'sources.json'))['branches']
    parent_lines=git('cat-file','-p',ANCHOR).decode().split('\n\n',1)[0].splitlines()
    assert {x.split()[1] for x in parent_lines if x.startswith('parent ')}=={s['sha'] for s in sources}
    indices=[json.loads(blob(BACKUP,'manifests/index-graphics.json'))]+json.loads(blob(BACKUP,'manifests/index-non-graphics.json'))
    assert {(x['name'],x['sha']) for x in indices}=={(x['name'],x['sha']) for x in sources}
    backup_checks=[]
    for idx in indices:
        actual=tree(idx['sha'])
        rows={}
        total=0
        for chunk in idx['chunks']:
            for row in csv.DictReader(io.StringIO(blob(BACKUP,chunk).decode('utf-8')),delimiter='\t',quoting=csv.QUOTE_NONE):
                p=row['sourcePath']
                assert p not in rows
                rows[p]=(row['mode'],row['gitObjectSha'],None)
                total+=int(row['bytes'])
        assert rows==actual, 'Manifest/tree mismatch '+idx['name']
        assert len(rows)==idx['files'] and total==idx['bytes']
        backup_checks.append(dict(name=idx['name'],commit=idx['sha'],files=len(rows),manifestBytes=total,status='TREE_IDENTITY_VERIFIED'))
    proof=json.loads(blob(head,'scripts/portraits/v2/provenance/recovery-tree-proof.json'))
    restored=[]
    for row in proof['records']:
        if row['disposition']!='ARCHIVE_ONLY': continue
        data=blob(GRAPH,row['source'])
        assert len(data)==row['bytes'] and git_blob(data)==row['gitBlobSha']
        assert git('rev-parse',GRAPH+':'+row['destination']).decode().strip()==row['gitBlobSha']
        restored.append(dict(path=row['source'],bytes=len(data),gitBlobSha=git_blob(data),sha256=hashlib.sha256(data).hexdigest()))
    assert len(restored)==25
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
    result=dict(volume=volume,assetsTree=ASSET_TREE,backupCommit=BACKUP,backupAnchor=ANCHOR,
        backupChecks=backup_checks,restoredExcluded=restored,bmad=dict(versionDeclared='6.12.4',officialInstallCertified=False,configuredAgents=len(config.get('agents',{}))),
        links=dict(documents=len(docs),relativeLinksChecked=checked,missing=missing),
        limitations=['Logical GitHub backup, not independent off-site backup','Backup manifest sizes not re-read for all archived blobs','Remote links and anchor fragments not tested','No BMAD workflow executed'])
    (out/'global-audit.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    print('GLOBAL AUDIT',json.dumps(dict(volume=volume,backupBranches=len(backup_checks),manifestFiles=sum(x['files'] for x in backup_checks),restored=len(restored),relativeLinks=checked,missing=missing),ensure_ascii=False))
    if missing: raise SystemExit('Broken relative documentation links: review required')
if __name__=='__main__': main(sys.argv[1])
