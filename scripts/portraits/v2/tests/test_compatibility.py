import tempfile
import unittest
from pathlib import Path
from PIL import Image
from scripts.portraits.v2.compatibility import compare_png, CompatibilityError

class CompatibilityTests(unittest.TestCase):
    def test_exact_rgba_and_hidden_rgb(self):
        with tempfile.TemporaryDirectory() as d:
            a,b=Path(d)/'a.png',Path(d)/'b.png'
            im=Image.new('RGBA',(512,512),(1,2,3,0))
            im.save(a); im.save(b)
            self.assertEqual(compare_png(a,b),0)
            im.putpixel((0,0),(2,2,3,0)); im.save(b)
            self.assertEqual(compare_png(a,b),1)

    def test_bad_dimensions(self):
        with tempfile.TemporaryDirectory() as d:
            a,b=Path(d)/'a.png',Path(d)/'b.png'
            Image.new('RGBA',(512,512)).save(a)
            Image.new('RGBA',(10,10)).save(b)
            with self.assertRaises(CompatibilityError):
                compare_png(a,b)
