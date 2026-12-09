import importlib.util
import unittest
from pathlib import Path
from PIL import Image

spec=importlib.util.spec_from_file_location('pilots',Path(__file__).resolve().parents[1]/'scripts/world/v2/produce_pilots.py')
p=importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)

class WorldPilotTests(unittest.TestCase):
    def test_frames(self):
        for m in p.load_json(p.MANIFEST)['maps']:
            p.validate_map(m)
            self.assertEqual(p.pixel(m['transform'],*m['viewBounds'][:2]),(0,0))

    def test_bad_transform(self):
        m=p.load_json(p.MANIFEST)['maps'][0]
        m['transform']=[2,0,0,2,0,126]
        with self.assertRaises(ValueError):
            p.validate_map(m)

    def test_harmonization_dimensions(self):
        a=Image.new('RGB',(24,18),'#c4b390')
        b=Image.new('RGB',(8,8),'#d0bc9d')
        prof=p.load_json(p.MANIFEST)['maps'][0]['profile']
        self.assertEqual(p.harmonize(a,b,prof).size,a.size)

    def test_dynamic_asset_blocked(self):
        a=p.Assets.__new__(p.Assets)
        a.entries={'B04-M01':{},'B05-O08':{}}
        for k in a.entries:
            with self.assertRaisesRegex(ValueError,'Dynamic asset'):
                a.open(k)

    def test_path_escape(self):
        with self.assertRaises(ValueError):
            p.safe_path(p.ROOT,'../outside')

if __name__=='__main__':
    unittest.main()
