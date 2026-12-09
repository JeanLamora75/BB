import importlib.util
import tempfile
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('pack',Path(__file__).resolve().parents[1]/'scripts/world/run/package.py')
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
class RunTests(unittest.TestCase):
    def test_path(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);self.assertEqual(p.safe(root,'assets/a.webp'),root/'assets/a.webp')
            for bad in ('../bad','/etc/passwd','x/../y','x//y','C:/x','x\\y'):
                with self.assertRaises(ValueError):p.safe(root,bad)
    def test_transform(self):
        self.assertEqual(p.pixel_bounds([2,0,0,2,0,0],[2896,2172]),[0,0,1448,1086])
        for bad in ([2,0,0,3,0,0],[0,0,0,0,0,0],[2,1,0,2,0,0]):
            with self.assertRaises(ValueError):p.pixel_bounds(bad,[10,10])
    def test_coverage(self):
        p.coverage([2,0,0,2,0,0],[20,20],[0,0,10,10],'map')
        with self.assertRaises(ValueError):p.coverage([2,0,0,2,0,0],[19,20],[0,0,10,10],'map')
    def test_anchor_roundoff(self):
        self.assertTrue(p.anchor_valid([15.000000000000002,20.0],30,20))
        self.assertFalse(p.anchor_valid([15.001,20],30,20))
        self.assertFalse(p.anchor_valid([float('nan'),20],30,20))
    def test_pair(self):
        f={'kind':'map','mapId':'R00','profile':'standard','viewBounds':[0,0,10,10],'transform':[2,0,0,2,0,0],'bytes':10}
        fr={**f,'kind':'frame','transform':[2,0,0,2,0,5],'bytes':6}
        p.check_pair(f,fr,16)
        with self.assertRaises(ValueError):p.check_pair(f,fr,15)
        with self.assertRaises(ValueError):p.check_pair(f,{**fr,'profile':'hd'},16)
        p.check_pair(f,{**fr,'transform':[1,0,0,1,0,2.5]},16)
        with self.assertRaises(ValueError):p.check_pair(f,{**fr,'transform':[1,0,0,2,0,5]},16)
        with self.assertRaises(ValueError):p.check_pair(f,{**fr,'transform':[1,0,0,1,1,5]},16)
if __name__=='__main__':unittest.main()
