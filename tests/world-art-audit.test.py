import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest
from PIL import Image

spec = importlib.util.spec_from_file_location('audit_art', Path(__file__).resolve().parents[1] / 'scripts/world/runtime/audit-art.py')
audit_art = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit_art)


class ArtAuditTest(unittest.TestCase):
    def test_rgba_alpha_bounds(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / 'sample.png'
            image = Image.new('RGBA', (8, 6), (0, 0, 0, 0))
            image.paste((50, 80, 20, 254), (2, 1, 7, 5))
            image.putpixel((0, 0), (0, 0, 0, 1))
            image.save(p)
            data = audit_art.audit_png(p, hashlib.sha256(p.read_bytes()).hexdigest(), [8, 6], 'RGBA', True)
            self.assertEqual(data['alphaBounds']['0'], [0, 0, 7, 5])
            self.assertEqual(data['alphaBounds']['24'], [2, 1, 7, 5])
            self.assertEqual(data['anchorStatus'], 'visual-validation-required')

    def test_hash_and_metadata_mismatch(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / 'sample.png'
            Image.new('RGB', (4, 3)).save(p)
            sha = hashlib.sha256(p.read_bytes()).hexdigest()
            with self.assertRaisesRegex(ValueError, 'SHA-256 mismatch'):
                audit_art.audit_png(p, '0' * 64, [4, 3], 'RGB')
            with self.assertRaisesRegex(ValueError, 'metadata mismatch'):
                audit_art.audit_png(p, sha, [4, 4], 'RGB')
            with self.assertRaisesRegex(ValueError, 'metadata mismatch'):
                audit_art.audit_png(p, sha, [4, 3], 'RGBA')

    def test_opaque_marker_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / 'sample.png'
            Image.new('RGBA', (4, 3), (0, 0, 0, 255)).save(p)
            with self.assertRaisesRegex(ValueError, 'transparency'):
                audit_art.audit_png(p, hashlib.sha256(p.read_bytes()).hexdigest(), [4, 3], 'RGBA', True)

    def test_reference_frames(self):
        self.assertEqual(audit_art.reference_frame('R00')['transform'], [2, 0, 0, 2, 0, 126])
        self.assertEqual(audit_art.reference_frame('R01')['transform'], [3, 0, 0, 3, 135, 15])
        points = [{'x': 263, 'y': 100}, {'x': 544, 'y': 465}]
        frame = audit_art.reference_frame('R02', points)
        self.assertEqual(frame['dimensions'], [1233, 1675])
        self.assertEqual(frame['transform'], [3, 0, 0, 3, -594, 5])
        self.assertEqual(frame['status'], 'historical-reference-only')
        self.assertEqual(audit_art.reference_frame('R12', [{'x': 1070, 'y': 846}, {'x': 1339, 'y': 999}])['dimensions'], [1620, 1350])

    def test_invalid_frame(self):
        with self.assertRaises(ValueError):
            audit_art.reference_frame('R13')
        with self.assertRaises(ValueError):
            audit_art.reference_frame('R02')
        with self.assertRaises(ValueError):
            audit_art.reference_frame('R02', [{'x': float('nan'), 'y': 0}])

    def test_paths_cannot_escape_root(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertEqual(audit_art.inside(root, 'assets/a.png'), root / 'assets/a.png')
            with self.assertRaises(ValueError):
                audit_art.inside(root, '../a.png')
            with self.assertRaises(ValueError):
                audit_art.inside(root, str(root / 'a.png'))


if __name__ == '__main__':
    unittest.main()
