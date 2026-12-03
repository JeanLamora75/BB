"""Portable scoped production archive with actual restored V2 execution."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from .archive import create_archive, restore_archive
from .cli import produce
from .migrated_catalogue import migrate_catalogues
from .resolver import _blob, _git, _json_blob
from .verify_evidence import verify

def sha(data):
    return hashlib.sha256(data).hexdigest()

def run(root,commit,out):
    out=Path(out).resolve()
    out.mkdir(parents=True,exist_ok=False)
    migration=migrate_catalogues(root,commit,out/'migration')
    entry=migration['entries'][0]
    manifest=_json_blob(root,commit,entry['manifestPath'])
    catalogue=entry['cataloguePath']
    candidate=produce(root,commit,manifest,catalogue,out/'candidate')
    verify(root,candidate,commit,expected_manifest=manifest,expected_catalogue=catalogue)
    with tempfile.TemporaryDirectory() as tmp:
        tmp=Path(tmp)
        stage=tmp/'stage'
        stage.mkdir()
        # Pin the complete scripts tree, including V1 helpers and schemas.
        paths=set(_git(root,'ls-tree','-r','--name-only',commit,'scripts').decode().splitlines())
        paths.update(entry['inputHashes'])
        paths.update((catalogue,entry['manifestPath'],entry['historicalEvidence']['path']))
        sources={}
        for path in sorted(paths):
            data=_blob(root,commit,path)
            target=stage/'source'/path
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(data)
            sources[path]=sha(data)
        import shutil
        shutil.copytree(candidate,stage/'candidate')
        shutil.copytree(out/'migration',stage/'migration')
        (stage/'reproduction.json').write_text(json.dumps(dict(sourceCommit=commit,
            sources=sources,manifestPath=entry['manifestPath'],cataloguePath=catalogue,
            pythonVersion=sys.version.split()[0]),sort_keys=True,indent=2)+'\n')
        archive=out/'production.zip'
        inventory=create_archive(stage,archive)
        restored=tmp/'restored'
        if restore_archive(archive,restored)!=inventory:
            raise ValueError('Restored inventory mismatch')
        source=restored/'source'
        for path,digest in sources.items():
            if sha((source/path).read_bytes())!=digest:
                raise ValueError('Restored source mismatch')
        # A new local commit is necessary because the archive intentionally
        # contains scoped source files rather than the entire original Git history.
        def git(*args):
            return subprocess.check_output(['git','-C',str(source),*args]).decode().strip()
        git('init','-q')
        git('add','-f','.')
        git('-c','user.name=BB archive replay','-c','user.email=replay@example.invalid','commit','-qm','Restore pinned source bytes')
        restored_commit=git('rev-parse','HEAD')
        replay=tmp/'replayed'
        subprocess.run([sys.executable,'-m','scripts.portraits.v2.cli','produce',
            '--root',str(source),'--commit',restored_commit,'--manifest',str(source/entry['manifestPath']),
            '--catalogue',catalogue,'--output',str(replay)],cwd=source,
            env={**os.environ,'PYTHONPATH':str(source)},check=True)
        from PIL import Image
        pngs=sorted(p.name for p in candidate.glob('*.png'))
        if pngs!=sorted(p.name for p in replay.glob('*.png')):
            raise ValueError('Replayed PNG inventory mismatch')
        for name in pngs:
            with Image.open(restored/'candidate'/name) as a, Image.open(replay/name) as b:
                if (a.mode,a.size,a.tobytes())!=(b.mode,b.size,b.tobytes()):
                    raise ValueError('Restored replay differs: '+name)
        report=dict(sourceCommit=commit,restoredCommit=restored_commit,
            archiveSha256=sha(archive.read_bytes()),archiveInventory=inventory,
            restoredSourceCount=len(sources),replayedPNGs=pngs,pixelDifferences=0,
            restorationStatus='PASS',replayStatus='PASS',publicationStatus='PENDING',
            artisticStatus='PENDING_HUMAN',scope='SC01-B01 scoped archive; installed Python dependencies required')
        (out/'archive-proof.json').write_text(json.dumps(report,sort_keys=True,indent=2)+'\n')
        print('ARCHIVE_REPLAY',len(sources),len(pngs),'zero pixel differences')
        return report

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root',default='.')
    p.add_argument('--commit',required=True)
    p.add_argument('--output',required=True)
    a=p.parse_args()
    run(a.root,a.commit,a.output)

if __name__=='__main__': main()
