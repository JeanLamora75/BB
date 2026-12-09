import importlib.util,unittest
from pathlib import Path
import numpy as np
from PIL import Image
s=importlib.util.spec_from_file_location('qualify',Path(__file__).resolve().parents[1]/'scripts/world/archive/qualify.py')
q=importlib.util.module_from_spec(s);s.loader.exec_module(q)
class VariantTests(unittest.TestCase):
    def test_mask(self):
        a=np.zeros((12,12),bool);a[4:8,5]=True
        self.assertTrue(q.compare(a,a,1)['pass'])
        self.assertTrue(q.compare(a,np.roll(a,1,axis=1),1)['pass'])
        self.assertFalse(q.compare(a,np.roll(a,2,axis=1),1)['pass'])
    def test_resize(self):
        self.assertEqual(q.resize_mask(Image.new('L',(31,19)),(16,10),16/31).size,(16,10))
    def test_roundtrip(self):
        self.assertLessEqual(q.roundtrip([3.2,0,0,3.2,147,-83],(110.3,62.5)),.001)
    def test_fit(self):
        self.assertEqual(q.fit([0,0,1448,1086],[1448,1086],1),(1,0,0))
if __name__=='__main__':unittest.main()
