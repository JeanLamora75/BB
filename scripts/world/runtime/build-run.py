"""Prepare the approved RUN bundle locally from the permanent archive, without re-encoding."""
import hashlib,json,shutil,tempfile,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
ARCHIVE=ROOT/'_bmad-output/test-artifacts/world/wl05/archive/world-lab-run-v1/world-lab-run-v1-candidate-48297513915.zip'
SHA='3ee7d89c790d84bf8d1c3beee997852d428d08ccbef29842846c200fae679bf1'
DEST=ROOT/'lab/world/assets'
def sha(b):return hashlib.sha256(b).hexdigest()
def require(ok,msg):
    if not ok:raise ValueError(msg)
def prepare():
    # A failed build must never leave an older active bootstrap.
    DEST.mkdir(parents=True,exist_ok=True)
    (DEST/'manifest.json').unlink(missing_ok=True)
    data=ARCHIVE.read_bytes();require(sha(data)==SHA,'RUN archive digest mismatch')
    with tempfile.TemporaryDirectory(dir=DEST.parent) as tmp:
        target=Path(tmp)/'run';target.mkdir()
        with zipfile.ZipFile(ARCHIVE) as z:
            require(z.testzip() is None and len(z.namelist())==len(set(z.namelist())),'Invalid RUN ZIP')
            sums=dict((n,h) for h,n in (l.split('  ',1) for l in z.read('SHA256SUMS.txt').decode().splitlines()))
            require(set(sums)==set(z.namelist())-{'SHA256SUMS.txt'} and len(sums)==100,'RUN inventory mismatch')
            for n,h in sums.items():require(sha(z.read(n))==h,'RUN member digest mismatch '+n)
            cat=json.loads(z.read('run-catalogue.json'));sess=json.loads(z.read('session-manifest.json'))
            require(sess['catalogue']['sha256']==sha(z.read('run-catalogue.json')) and cat['version']==sess['version']=='world-lab-run-v1' and sess['geometryVersion']=='W05-bfbb99474943bd144cf90d0a69814dfd9a62683f','Incompatible RUN')
            require(len(cat['assets'])==92,'RUN resource count')
            assets={}
            for a in cat['assets']:
                path=a['path'];aid=a['assetId']
                require(path.startswith('assets/world/run/world-lab-run-v1/') and all(x not in ('','..','.') for x in path.split('/')) and path.endswith('.webp') and aid not in assets,'Invalid RUN path/ID')
                content=z.read(path);require(sha(content)==a['sha256'] and len(content)==a['bytes'],'RUN resource mismatch')
                prefix='assets/world/run/world-lab-run-v1/'
                relative=('markers/' if a['kind']=='marker' else 'maps/')+'world-lab-run-v1/'+path.removeprefix(prefix)
                f=target/relative;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(content)
                keys=('assetId','kind','mapId','profile','width','height','transform','viewBounds','bytes','sha256','path','decodedRgbaBytes','anchorPixels','cssWidth','dpr','targetCss')
                assets[aid]={k:a[k] for k in keys if k in a};assets[aid]['path']=relative
            profiles={}
            for profile,p in sess['profiles'].items():
                maps={rid:{'fund':v['defaultFund'],'frameFund':v['optionalFramePair']['fund'],'frame':v['optionalFramePair']['frame']} for rid,v in p['maps'].items()}
                profiles[profile]={'maps':maps,'markers':p['markers'],'limits':p['limits']}
            boot={'schemaVersion':1,'version':sess['version'],'geometryVersion':sess['geometryVersion'],'archiveSha256':SHA,'catalogueSha256':sess['catalogue']['sha256'],'assets':assets,'profiles':profiles,'memory':sess['policy']['memory']}
            # No source provenance or archival proofs in initial payload; authoritative package remains immutable.
            (target/'manifest.json').write_text(json.dumps(boot,separators=(',',':'),ensure_ascii=False),encoding='utf-8')
        for folder in ('maps','markers'):
            destination=DEST/folder/'world-lab-run-v1'
            if destination.exists():shutil.rmtree(destination)
            destination.parent.mkdir(parents=True,exist_ok=True)
            (target/folder/'world-lab-run-v1').rename(destination)
        (target/'manifest.json').rename(DEST/'manifest.json')
    print('World Lab RUN: 92 approved WebP materialized, compact manifest', (DEST/'manifest.json').stat().st_size,'bytes')
if __name__=='__main__':prepare()
