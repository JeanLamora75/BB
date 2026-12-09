"""Archive exact GitHub artifact ZIPs; download via authenticated gh CLI, never Python network."""
import argparse,hashlib,json,subprocess,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
CFG=json.loads((ROOT/'scripts/world/archive/manifest.json').read_text())
def require(ok,msg):
    if not ok: raise ValueError(msg)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def verify(root):
    for a in CFG['archives']:
        p=root/a['file']
        require(p.is_file() and p.stat().st_size==a['bytes'] and sha(p)==a['sha256'],'Archive digest mismatch '+a['file'])
        with zipfile.ZipFile(p) as z:
            names=z.namelist()
            require(len(names)==len(set(names)) and z.testzip() is None,'Invalid ZIP '+a['file'])
    return len(CFG['archives'])
def download(root,repo):
    require(repo=='JeanLamora75/BB','Unexpected repository')
    root.mkdir(parents=True,exist_ok=False)
    for a in CFG['archives']:
        p=root/a['file']
        with p.open('wb') as f:
            subprocess.run(['gh','api','--method','GET',f"repos/{repo}/actions/artifacts/{a['id']}/zip"],stdout=f,check=True)
        require(p.stat().st_size==a['bytes'] and sha(p)==a['sha256'],'Downloaded ZIP mismatch '+a['file'])
    verify(root)
    with zipfile.ZipFile(root/CFG['runPackage']) as z:
        for name in ('run-catalogue.json','session-manifest.json','validation.json','SHA256SUMS.txt'):
            (root/('RUN-'+name)).write_bytes(z.read(name))
    (root/'archive-index.json').write_text(json.dumps({**CFG,'archiveBuildCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'recovery':'Unzip the exact RUN candidate archive at an isolated destination; use SHA256SUMS.txt and scripts/world/run/package.py --validate-only. Sources and recipes remain in the pinned Git history.'},indent=2)+'\n')
    files=sorted(p for p in root.iterdir() if p.is_file())
    (root/'SHA256SUMS.txt').write_text('\n'.join(sha(p)+'  '+p.name for p in files)+'\n')
    print('Archived',len(CFG['archives']),'original ZIPs,',sum(a['bytes'] for a in CFG['archives']),'bytes')
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('--root',type=Path,required=True);a.add_argument('--repo');a.add_argument('--verify-only',action='store_true');v=a.parse_args()
    if v.verify_only:print('Verified',verify(v.root),'ZIPs')
    else:download(v.root,v.repo)
