import hashlib
import unittest
from PIL import Image
from scripts.portraits.v2.cli import produce
from scripts.portraits.v2.occlusion import OcclusionError
import test_cli

class GraphIntegrationTests(unittest.TestCase):
    def setUp(self):
        fixture = test_cli.CliTests('test_four_assemblies_and_unchanged_files')
        fixture.setUp()
        self.addCleanup(fixture.doCleanups)
        self.f = fixture.fixture
        self.output = fixture.output
        f = self.f
        scar = Image.new('RGBA', (512,512)); scar.putpixel((10,20),(0,255,0,255))
        scar.save(f.root/'scar.png')
        support = Image.new('L',(512,512),255); support.save(f.root/'all.png')
        protected = Image.new('L',(512,512)); protected.save(f.root/'protected.png')
        def ref(name):
            return dict(path=name,sha256=hashlib.sha256((f.root/name).read_bytes()).hexdigest())
        self.ref = ref
        for scenario in f.catalogue['scenario'][0]['scenarios']:
            scenario['before'][0].update(id='context',category='background',support=ref('all.png'))
            scenario['after']=[dict(ref('scar.png'),id='scar',category='scar',support=ref('all.png'))]
            scenario['protected']=ref('protected.png')
            scenario['edges']=[['context','candidate-0'],['candidate-0','scar']]
        # The candidate must remain partly visible after the scar overlay.
        layer=Image.open(f.root/'layer.png').copy(); layer.putpixel((11,20),(255,0,0,255)); layer.save(f.root/'layer.png')
        mask=Image.open(f.root/'mask.png').copy(); mask.putpixel((11,20),255); mask.save(f.root/'mask.png')
        f.catalogue['components'][0]['layers'][0].update(ref('layer.png'))
        f.catalogue['components'][0]['masks'][0].update(ref('mask.png'))

    def test_graph_priority(self):
        f=self.f
        produce(f.root,f.commit(),f.manifest,'catalogue.json',self.output)
        with Image.open(self.output/'s0-candidate.png') as image:
            self.assertEqual(image.getpixel((10,20)),(0,255,0,255))
            self.assertEqual(image.getpixel((11,20)),(255,0,0,255))

    def test_reverse_priority_rejected(self):
        f=self.f
        f.catalogue['scenario'][0]['scenarios'][0]['edges'].append(['scar','candidate-0'])
        with self.assertRaises(OcclusionError):
            produce(f.root,f.commit(),f.manifest,'catalogue.json',self.output)
        self.assertFalse(self.output.exists())
