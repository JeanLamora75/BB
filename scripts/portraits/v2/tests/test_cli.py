import hashlib
import json
from pathlib import Path
import subprocess
import unittest
from PIL import Image
from test_resolution import AcceptanceTests as Fixture
from scripts.portraits.v2.cli import produce


class CliTests(unittest.TestCase):
    def setUp(self):
        self.fixture = Fixture('test_ac01_complete_single_candidate')
        self.fixture.setUp()
        self.addCleanup(self.fixture.doCleanups)
        f = self.fixture
        f.catalogue['anchor'][0]['normalization'] = 'resize-square-lanczos'
        layer = Image.new('RGBA', (512, 512))
        layer.putpixel((10, 20), (240, 10, 20, 255))
        layer.save(f.root/'layer.png')
        f.catalogue['components'][0]['layers'][0]['sha256'] = hashlib.sha256((f.root/'layer.png').read_bytes()).hexdigest()
        mask = Image.new('L', (512,512)); mask.putpixel((10,20),255); mask.save(f.root/'mask.png')
        f.catalogue['components'][0]['masks'][0]['sha256'] = hashlib.sha256((f.root/'mask.png').read_bytes()).hexdigest()
        scenarios = []
        for n in range(4):
            img = Image.new('RGBA',(512,512)); img.putpixel((40,40),(n*50,20,30,255)); name=f'context-{n}.png'; img.save(f.root/name)
            scenarios.append(dict(scenarioId=f's{n}', before=[dict(path=name,sha256=hashlib.sha256((f.root/name).read_bytes()).hexdigest())], after=[]))
        f.catalogue['scenario'][0].update(requiredCount=4, scenarios=scenarios)
        self.commit=f.commit()
        self.output=f.root/'output'

    def test_four_assemblies_and_unchanged_files(self):
        f=self.fixture
        files=list(f.root.glob('*.png'))
        before={p:hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
        produce(f.root,self.commit,f.manifest,'catalogue.json',self.output)
        self.assertEqual(before,{p:hashlib.sha256(p.read_bytes()).hexdigest() for p in files})
        with Image.open(self.output/'assemblages.png') as sheet:
            self.assertEqual(sheet.size,(1024,1024))
            for i in range(4):
                with Image.open(self.output/f's{i}-candidate.png') as result, Image.open(self.output/f's{i}-witness.png') as witness:
                    self.assertNotEqual(result.getpixel((10,20)),witness.getpixel((10,20)))
                    self.assertEqual(result.getpixel((40,40)),witness.getpixel((40,40)))
                    self.assertEqual(result.tobytes(),sheet.crop((i%2*512,i//2*512,i%2*512+512,i//2*512+512)).tobytes())
        with self.assertRaises(FileExistsError):
            produce(f.root,self.commit,f.manifest,'catalogue.json',self.output)

    def test_missing_scenarios_rejected(self):
        f=self.fixture
        f.catalogue['scenario'][0]['scenarios']=[]
        with self.assertRaises(ValueError):
            produce(f.root,f.commit(),f.manifest,'catalogue.json',self.output)
        self.assertFalse(self.output.exists())
