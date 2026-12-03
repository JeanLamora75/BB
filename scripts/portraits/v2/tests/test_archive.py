import tempfile
import unittest
from pathlib import Path
from scripts.portraits.v2.archive import create_archive, verify_archive, ArchiveError

class ArchiveTests(unittest.TestCase):
    def test_roundtrip(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)/'source'; root.mkdir()
            (root/'audit.json').write_text('{}')
            (root/'image.png').write_bytes(b'fixture')
            target=Path(d)/'proof.zip'
            create_archive(root,target)
            self.assertEqual(set(verify_archive(target)),{'audit.json','image.png'})
            with self.assertRaises(FileExistsError):
                create_archive(root,target)
    def test_corruption(self):
        with tempfile.TemporaryDirectory() as d:
            target=Path(d)/'bad.zip'; target.write_bytes(b'not a zip')
            with self.assertRaises(ArchiveError): verify_archive(target)
    def test_symlink_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)/'source'; root.mkdir()
            (root/'link').symlink_to('/etc/passwd')
            with self.assertRaises(ArchiveError): create_archive(root,Path(d)/'proof.zip')
