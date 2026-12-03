import json
import unittest
from test_cli import CliTests as Fixture
from scripts.portraits.v2.cli import produce
from scripts.portraits.v2.verify_evidence import verify
from scripts.portraits.v2.archive import create_archive, restore_archive

class PublicationEvidenceTests(unittest.TestCase):
    def setUp(self):
        f=Fixture('test_four_assemblies_and_unchanged_files')
        f.setUp()
        self.addCleanup(f.doCleanups)
        self.root=f.fixture.root
        self.commit=f.commit
        self.output=f.output
        produce(self.root,self.commit,f.fixture.manifest,'catalogue.json',self.output)
    def verify(self):
        return verify(self.root,self.output,self.commit)
    def edit_audit(self,change):
        p=self.output/'composition-evidence.json'
        audit=json.loads(p.read_text())
        change(audit)
        p.write_text(json.dumps(audit))
    def test_valid(self):
        self.assertEqual(self.verify()['sourceCommit'],self.commit)
    def test_missing(self):
        (self.output/'component.png').unlink()
        with self.assertRaises(ValueError): self.verify()
    def test_extra(self):
        (self.output/'unexpected.txt').write_text('unexpected')
        with self.assertRaises(ValueError): self.verify()
    def test_changed_png(self):
        with (self.output/'component.png').open('ab') as f: f.write(b'changed')
        with self.assertRaises(ValueError): self.verify()
    def test_false_pass(self):
        def change(audit):
            audit['ruleStatuses']['BB-GFX-12']=dict(audit['ruleStatuses']['BB-GFX-03'])
        self.edit_audit(change)
        with self.assertRaisesRegex(ValueError,'Unexpected rule certification'): self.verify()
    def test_missing_rule(self):
        self.edit_audit(lambda a:a['ruleStatuses'].pop('BB-GFX-12'))
        with self.assertRaisesRegex(ValueError,'Incomplete rule report'): self.verify()
    def test_archive_roundtrip(self):
        self.verify()
        archive=self.root/'candidate.zip'
        restored=self.root/'restored'
        expected=create_archive(self.output,archive)
        self.assertEqual(restore_archive(archive,restored),expected)
        self.assertEqual(verify(self.root,restored,self.commit),self.verify())
