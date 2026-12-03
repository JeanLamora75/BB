import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
import zipfile
from scripts.portraits.v2.archive import create_archive, verify_archive, restore_archive, ArchiveError
from scripts.portraits.v2.resume import verify_state, write_state

class PublicationTests(unittest.TestCase):
    def test_restore_and_tamper(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)/'src'; root.mkdir()
            (root/'audit.json').write_bytes(b'{}')
            target=Path(d)/'proof.zip'
            hashes=create_archive(root,target)
            restored=Path(d)/'restored'
            self.assertEqual(restore_archive(target,restored),hashes)
            self.assertEqual((restored/'audit.json').read_bytes(),b'{}')
            bad=Path(d)/'bad.zip'
            with zipfile.ZipFile(bad,'w') as z:
                z.writestr('audit.json',b'tampered')
                z.writestr('SHA256SUMS.json',json.dumps(hashes))
            with self.assertRaises(ArchiveError): verify_archive(bad)

    def test_remote_resume(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)/'repo'; root.mkdir()
            remote=Path(d)/'remote.git'
            def git(*args):
                return subprocess.check_output(['git','-C',str(root),*args],stderr=subprocess.STDOUT).decode().strip()
            git('init','-b','main')
            git('config','user.email','fixture@example.invalid')
            git('config','user.name','Fixture')
            git('commit','--allow-empty','-m','source')
            source=git('rev-parse','HEAD')
            (root/'proof').mkdir()
            (root/'proof'/'audit.json').write_bytes(b'{}')
            git('add','proof'); git('commit','-m','evidence')
            evidence=git('rev-parse','HEAD')
            subprocess.check_call(['git','init','--bare',str(remote)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            git('remote','add','origin',str(remote))
            git('push','origin','main'); git('fetch','origin','main')
            state=dict(productionId='test',sourceCommit=source,evidenceCommit=evidence,evidencePath='proof',
                       hashes={'audit.json':hashlib.sha256(b'{}').hexdigest()},technical='PASS',artistic='PENDING',
                       compatibility='PENDING',publication='VERIFIED',nextAction='review',blockers=[])
            path=Path(d)/'state.json'; write_state(state,path)
            self.assertEqual(verify_state(root,json.loads(path.read_text()),'origin/main'),state)
            (root/'proof'/'audit.json').write_bytes(b'changed')
            git('add','proof'); git('commit','-m','tamper'); git('push','origin','main'); git('fetch','origin','main')
            with self.assertRaises(ValueError): verify_state(root,state,'origin/main')
