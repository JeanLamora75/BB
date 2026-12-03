import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from scripts.portraits.v2.migrated_catalogue import migrate_catalogues, references
from scripts.portraits.v2.archive import create_archive, restore_archive, verify_archive

class MigratedCatalogueTests(unittest.TestCase):
    def setUp(self):
        self.payload=b'original-resource'
        self.sha=hashlib.sha256(self.payload).hexdigest()
        self.catalogue={'templates':[], 'components':[{'componentId':'SC01','revision':1,
            'status':'candidate','layers':[{'path':'layer.png','sha256':self.sha}]}]}
        self.manifest={'mode':'exploratory'}
    def blob(self,root,commit,path):
        if path=='layer.png': return self.payload
        if path.endswith('.json'): return json.dumps(self.catalogue if '/catalogues/' in path else self.manifest).encode()
        return b'historical approval document'
    def read(self,root,commit,path):
        return json.loads(self.blob(root,commit,path))
    def migrate(self,out):
        with patch('scripts.portraits.v2.migrated_catalogue._blob',side_effect=self.blob), patch('scripts.portraits.v2.migrated_catalogue._json_blob',side_effect=self.read), patch('scripts.portraits.v2.migrated_catalogue.resolve',return_value={'component':self.catalogue['components'][0]}), patch('scripts.portraits.v2.migrated_catalogue.inventory',return_value={'records':[]}):
            return migrate_catalogues('.', 'a'*40,out)
    def test_scoped_candidate_status(self):
        with tempfile.TemporaryDirectory() as t:
            report=self.migrate(Path(t)/'output')
            self.assertEqual(len(report['entries']),4)
            self.assertEqual(report['certificationStatus'],'INCOMPLETE')
            for entry in report['entries']:
                self.assertEqual(entry['artisticStatus'],'PENDING_HUMAN')
                self.assertEqual(entry['inputHashes'],{'layer.png':self.sha})
    def test_changed_source(self):
        self.payload=b'changed'
        with tempfile.TemporaryDirectory() as t:
            with self.assertRaisesRegex(ValueError,'SHA mismatch'): self.migrate(Path(t)/'out')
    def test_false_approval(self):
        self.catalogue['components'][0]['status']='approved'
        with tempfile.TemporaryDirectory() as t:
            with self.assertRaisesRegex(ValueError,'cannot promote'): self.migrate(Path(t)/'out')
    def test_homologation_request(self):
        self.manifest['mode']='homologation'
        with tempfile.TemporaryDirectory() as t:
            with self.assertRaisesRegex(ValueError,'cannot promote'): self.migrate(Path(t)/'out')
    def test_nested_references(self):
        self.assertEqual(list(references({'nested':[{'path':'x','sha256':'a'}]})),[('x','a')])
    def test_archive_roundtrip_and_existing_destination(self):
        with tempfile.TemporaryDirectory() as t:
            root=Path(t); source=root/'source'; source.mkdir()
            (source/'layer.png').write_bytes(self.payload)
            archive=root/'archive.zip'
            expected=create_archive(source,archive)
            self.assertEqual(verify_archive(archive),expected)
            restored=root/'restored'
            self.assertEqual(restore_archive(archive,restored),expected)
            self.assertEqual((restored/'layer.png').read_bytes(),self.payload)
            with self.assertRaises(FileExistsError): restore_archive(archive,restored)
