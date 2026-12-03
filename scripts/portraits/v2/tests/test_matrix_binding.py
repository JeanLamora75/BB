"""Negative and positive checks of committed matrix resource bindings."""
import copy
import hashlib
import unittest
from PIL import Image
from test_cli import CliTests as Fixture
from scripts.portraits.v2.cli import produce

class MatrixBindingTests(unittest.TestCase):
    def setUp(self):
        f=Fixture('test_four_assemblies_and_unchanged_files')
        f.setUp()
        self.addCleanup(f.doCleanups)
        self.f=f.fixture
        self.output=f.output
        self.profile=self.f.catalogue['scenario'][0]
        rows=[]
        for i,s in enumerate(self.profile['scenarios']):
            row=dict(scenarioId=s['scenarioId'],skinDepth=('light','medium','tan','dark')[i])
            bindings={}
            for axis in ('eyes','eyebrows','nose','mouth','hair'):
                name=f'{axis}-{i}'
                row[axis]=name
                path=name+'.png'
                im=Image.new('RGBA',(512,512))
                im.putpixel((60+len(bindings),60),(i*50,40,90,255))
                im.save(self.f.root/path)
                ref=dict(path=path,sha256=hashlib.sha256((self.f.root/path).read_bytes()).hexdigest())
                item=copy.deepcopy(self.f.catalogue['components'][0])
                item.update(componentId=name,categoryId=axis,layers=[dict(ref,slot=axis)],masks=[],colorRoles=[])
                self.f.catalogue['components'].append(item)
                bindings[axis]={'componentId':name,'revision':1}
                s['before'].append(ref)
            rows.append(row)
            s.update(matrixCase=[s['scenarioId']],variation=row,matrixResources=bindings)
        self.profile['matrix']=dict(profileId='binding-test',revision=1,kind='tattoo',rows=rows)
    def run_candidate(self):
        return produce(self.f.root,self.f.commit(),self.f.manifest,'catalogue.json',self.output)
    def test_complete_binding(self):
        import json
        self.run_candidate()
        audit=json.loads((self.output/'composition-evidence.json').read_text())
        self.assertEqual(audit['matrix']['resourceBindingStatus'],'PASS')
        self.assertEqual(audit['matrix']['boundCases'],4)
    def test_partial_binding(self):
        del self.profile['scenarios'][0]['matrixResources']
        with self.assertRaisesRegex(ValueError,'Partially bound'):
            self.run_candidate()
        self.assertFalse(self.output.exists())
    def test_wrong_revision(self):
        self.profile['scenarios'][0]['matrixResources']['eyes']['revision']=0
        with self.assertRaisesRegex(ValueError,'Exact matrix resource revision'):
            self.run_candidate()
    def test_wrong_png(self):
        self.profile['scenarios'][0]['before'].pop(1)
        with self.assertRaisesRegex(ValueError,'Declared matrix layer not used'):
            self.run_candidate()
    def test_wrong_identity(self):
        self.profile['scenarios'][0]['matrixResources']['eyes']['componentId']='eyes-1'
        with self.assertRaisesRegex(ValueError,'Matrix identity mismatch'):
            self.run_candidate()
    def test_wrong_sha(self):
        self.f.catalogue['components'][1]['layers'][0]['sha256']='0'*64
        with self.assertRaisesRegex(ValueError,'SHA-256 mismatch'):
            self.run_candidate()
