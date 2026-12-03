import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image
import test_cli
from scripts.portraits.v2.cli import produce
from scripts.portraits.v2.archive import create_archive, restore_archive

class ContextSequenceTests(unittest.TestCase):
    def test_five_candidates_binary_transport(self):
        fixture=test_cli.CliTests('test_four_assemblies_and_unchanged_files')
        fixture.setUp()
        self.addCleanup(fixture.doCleanups)
        f=fixture.fixture
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            measured=[]
            for n in range(5):
                ident=f'T03-fixture-{n}'
                f.catalogue['components'][0]['componentId']=ident
                f.manifest.update(productionId=ident,componentId=ident)
                layer=Image.new('RGBA',(512,512))
                layer.putpixel((10,20),(200+n*10,10,20,255))
                layer.save(f.root/'layer.png')
                f.catalogue['components'][0]['layers'][0]['sha256']=hashlib.sha256((f.root/'layer.png').read_bytes()).hexdigest()
                commit=f.commit()
                out=root/ident
                produce(f.root,commit,f.manifest,'catalogue.json',out)
                archive=root/(ident+'.zip')
                hashes=create_archive(out,archive)
                restored=root/(ident+'-restored')
                self.assertEqual(restore_archive(archive,restored),hashes)
                packet=json.loads((restored/'audit-summary.json').read_text())
                self.assertEqual(packet['component']['id'],ident)
                self.assertEqual(packet['portraitsProduced'],4)
                self.assertEqual(packet['sourceCommit'],commit)
                self.assertEqual(packet['publication'],'UNVERIFIED')
                with Image.open(restored/'component.png') as im:
                    self.assertEqual(im.getpixel((10,20)),(200+n*10,10,20,255))
                measured.append(dict(candidate=ident,portraits=4,summaryBytes=(restored/'audit-summary.json').stat().st_size,zipBytes=archive.stat().st_size,manualBase64=0))
            print(json.dumps({'scope':'synthetic CI, not ChatGPT telemetry','measurements':measured},sort_keys=True))
