import importlib.util
import unittest
from pathlib import Path
import numpy as np
spec=importlib.util.spec_from_file_location('qualify',Path(__file__).resolve().parents[1]/'scripts/world/qualification/check.py')
q=importlib.util.module_from_spec(spec);spec.loader.exec_module(q)

class QualificationTests(unittest.TestCase):
    def test_exact(self):
        a=np.zeros((12,12),bool);a[4:8,5]=True
        self.assertEqual(q.compare_masks(a,a,1)['maxDistancePx'],0)
    def test_shift(self):
        a=np.zeros((12,12),bool);a[4:8,5]=True
        b=np.roll(a,1,axis=1)
        self.assertTrue(q.compare_masks(a,b,1)['pass'])
        self.assertFalse(q.compare_masks(a,np.roll(a,2,axis=1),1)['pass'])
    def test_empty(self):
        a=np.zeros((12,12),bool)
        with self.assertRaises(ValueError):q.compare_masks(a,a,1)
    def test_fit(self):
        self.assertEqual(q.fit([-45,35,510,670],[510,670]),(1,45,-35))
        self.assertEqual(q.fit([0,0,1448,1086],[1448,1086]),(1,0,0))
if __name__=='__main__':unittest.main()
