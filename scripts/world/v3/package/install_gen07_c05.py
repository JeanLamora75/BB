"""Install the exact qualified package locally, without executing or rendering it."""
import argparse,hashlib,json,os,shutil,tempfile,zipfile
from pathlib import Path
PACKAGE_SHA='4d2c659a9253f9db2ccd2312f8b2a2009d1c0e01ef4ea00257ea2a644ab1fe98'
MANIFEST_SHA='cbbc84eb012c1b2f3167d1b8c7fad9f9d2720b3904097fe983d62c83eed1f23f'
def sha(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def install(archive,target):
    if sha(archive)!=PACKAGE_SHA:raise ValueError('Empreinte paquet V3 incompatible')
    if target.exists() or target.is_symlink():raise FileExistsError('Installation existante : aucun écrasement')
    target.parent.mkdir(parents=True,exist_ok=True)
    # Atomic directory creation serializes cooperating installers for this target.
    lock=target.parent/('.'+target.name+'.install-lock')
    try:
        lock.mkdir()
    except FileExistsError:
        raise FileExistsError('Installation V3 déjà en cours ou verrou résiduel') from None
    stage=None
    try:
        if target.exists() or target.is_symlink():raise FileExistsError('Installation existante : aucun écrasement')
        stage=Path(tempfile.mkdtemp(prefix='.v3-stage-',dir=target.parent))
        with zipfile.ZipFile(archive) as z:
            raw=z.read('v3-experimental.json')
            if hashlib.sha256(raw).hexdigest()!=MANIFEST_SHA:raise ValueError('Manifeste incompatible')
            m=json.loads(raw)
            expected={}
            for level in m['zoomLevels']:
                for layer,record in level['layers'].items():
                    for t in record['tiles']:
                        name='tiles/'+t['path']
                        if name in expected:raise ValueError('Doublon')
                        expected[name]=t
            files=[i.filename for i in z.infolist() if not i.is_dir()]
            if len(files)!=len(set(files)) or set(files)!=set(expected)|{'v3-experimental.json','qualification.json'} or len(expected)!=1362:raise ValueError('Inventaire incompatible')
            for name,t in expected.items():
                data=z.read(name)
                if len(data)!=t['bytes'] or hashlib.sha256(data).hexdigest()!=t['sha256']:raise ValueError('Tuile invalide '+name)
                p=stage/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
            (stage/'v3-experimental.json').write_bytes(raw)
        # Directory rename on the same volume; never replace an existing installation.
        if target.exists() or target.is_symlink():raise FileExistsError(target)
        stage.rename(target)
    finally:
        try:
            if stage is not None and stage.exists():shutil.rmtree(stage)
        finally:
            lock.rmdir()
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('archive',type=Path);p.add_argument('--target',type=Path,default=Path(__file__).resolve().parents[4]/'assets/world/cartography/runtime/v3/qualified-c05')
    a=p.parse_args();install(a.archive,a.target);print('V3 : installation locale authentifiée')
