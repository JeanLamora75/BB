import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from production_pipeline import ROOT, run, archive

MANIFEST = ROOT / 'scripts/portraits/production-manifests/P06-v2.json'

class ProductionTests(unittest.TestCase):
    def test_real_four_faces_and_zip(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / 'proof'
            report = run(MANIFEST, out)
            self.assertEqual(len(report['faces']), 4)
            self.assertEqual(report['artistic_validation'], 'pending')
            for face in report['faces']:
                self.assertEqual(face['outside_changed'], 0)
                self.assertEqual(face['protected_changed'], 0)
                self.assertGreater(face['changed_pixels'], 0)
            self.assertTrue(archive(out).is_file())
            with self.assertRaises(ValueError):
                run(MANIFEST, out)

    def test_missing_and_wrong_hash(self):
        cfg = json.loads(MANIFEST.read_text())
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'bad.json'
            out = Path(d) / 'proof'
            cfg['base_sha256'] = '0' * 64
            p.write_text(json.dumps(cfg))
            with self.assertRaisesRegex(ValueError, 'SHA-256'):
                run(p, out)
            self.assertFalse(out.exists())
            cfg = json.loads(MANIFEST.read_text())
            cfg['faces'][0]['eyes'] = 'absent.png'
            p.write_text(json.dumps(cfg))
            with self.assertRaisesRegex(ValueError, 'absente'):
                run(p, out)
            self.assertFalse(out.exists())

if __name__ == '__main__':
    unittest.main()
