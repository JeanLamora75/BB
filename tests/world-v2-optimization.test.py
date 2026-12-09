import importlib.util
import unittest
from pathlib import Path
from PIL import Image
spec=importlib.util.spec_from_file_location('opt',Path(__file__).resolve().parents[1]/'scripts/world/optimization/optimize.py')
o=importlib.util.module_from_spec(spec);spec.loader.exec_module(o)
class CompressionTests(unittest.TestCase):
    def test_no_upscale(self):
        im=Image.new('RGB',(31,19),'red')
        out,s,dy=o.resize(im,1024);self.assertEqual(out.size,im.size);self.assertEqual(s,1);self.assertEqual(out.tobytes(),im.tobytes())
    def test_uniform_bounds(self):
        for size in [(2896,2172),(1233,1485),(1437,1509)]:
            out,s,dy=o.resize(Image.new('RGB',size),1024)
            self.assertEqual(max(out.size),1024)
            self.assertTrue(all(0<=actual-original*s<1.000001 for actual,original in zip(out.size,size)))
    def test_marker_bottom(self):
        for w,h in [(1503,1000),(1434,1005),(1414,991),(1517,997)]:
            out,s,dy=o.resize(Image.new('RGBA',(w,h)),44,True)
            self.assertAlmostEqual(w*s/2,out.width/2);self.assertAlmostEqual(h*s+dy,out.height)
    def test_alpha_and_lossless(self):
        im=Image.new('RGBA',(20,20),(0,0,0,0));im.paste((50,80,20,254),(2,2,16,16))
        for k in o.KINDS:
            stats=o.metrics(im,o.encode(im,k),k);self.assertTrue(stats['alphaExact'])
            if k in ('png','lossless'):self.assertTrue(stats['pixelExact'])
    def test_budget_selection(self):
        t={k:{'bytes':b,'eligible':True} for k,b in zip(o.KINDS,[2000,1500,900,700,400,300])}
        self.assertEqual(o.choose(t,800),'q90');self.assertIsNone(o.choose(t,100))
if __name__=='__main__':unittest.main()
