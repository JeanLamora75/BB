import importlib.util
import unittest
from pathlib import Path
from PIL import Image
spec=importlib.util.spec_from_file_location('markers',Path(__file__).resolve().parents[1]/'scripts/world/markers/produce.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class MarkerTests(unittest.TestCase):
    def test_crop_and_anchor(self):
        im=Image.new('RGBA',(10,10),(0,0,0,0))
        im.paste((50,80,20,254),(2,1,8,8))
        im.putpixel((0,0),(1,2,3,1))
        cropped,r=m.crop_marker(im)
        self.assertEqual(r['cropBox'],[2,1,8,8])
        self.assertEqual(r['anchorPixels'],(3,7))
        self.assertEqual(r['sourceAnchorPixels'],(5,8))
        self.assertEqual(cropped.tobytes(),im.crop((2,1,8,8)).tobytes())
        self.assertEqual(cropped.getchannel('A').getextrema(),(254,254))
        self.assertEqual(r['nonzeroPixelsDiscarded'],1)
    def test_invalid_alpha(self):
        for im in (Image.new('RGB',(4,4)),Image.new('RGBA',(4,4),(1,2,3,0)),Image.new('RGBA',(4,4),(1,2,3,255))):
            with self.assertRaises(ValueError):m.crop_marker(im)
    def test_placement(self):
        for w in (30,36,44,88):
            x,y,s=m.placement((3,7),(6,7),w,(151.2,73.6))
            self.assertAlmostEqual(x+3*s,151.2)
            self.assertAlmostEqual(y+7*s,73.6)
    def test_no_normalization(self):
        im=Image.new('RGBA',(5,5),(0,0,0,0))
        im.paste((9,8,7,231),(1,1,4,4))
        cropped,r=m.crop_marker(im)
        self.assertEqual(cropped.getpixel((1,1)),(9,8,7,231))
        self.assertEqual(r['alphaMassRetained'],1)

if __name__=='__main__':unittest.main()
