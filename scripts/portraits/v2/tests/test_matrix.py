import unittest
from scripts.portraits.v2.matrix import plan, coverage, require_resources, rule_report, validate_production_matrix
from test_cli import CliTests as Fixture
from scripts.portraits.v2.cli import produce
import json

class MatrixTests(unittest.TestCase):
    def profile(self,kind,**kwargs):
        return dict(profileId='test-v1',revision=1,kind=kind,**kwargs)
    def test_110_eyebrows(self):
        p=self.profile('eyebrows',brows=[f'S{i:02}' for i in range(1,11)],eyes=[f'E{i:02}' for i in range(1,12)])
        cases=plan(p)
        self.assertEqual(coverage(p,cases),110)
        with self.assertRaises(ValueError): coverage(p,cases[:-1])
        with self.assertRaises(ValueError): coverage(p,cases[:-1]+cases[:1])
        p['eyes'].pop()
        with self.assertRaises(ValueError): plan(p)
    def test_140_hair(self):
        p=self.profile('facial-hair',mouths=[f'B{i:02}' for i in range(1,11)],states=['shaved']+[f'P{i:02}' for i in range(1,14)])
        self.assertEqual(len(plan(p)),140)
        p['states'].remove('shaved')
        with self.assertRaises(ValueError): plan(p)
    def test_tattoo_axes(self):
        rows=[dict(scenarioId=f's{i}',skinDepth=depth,**{a:f'{a}-{i}' for a in ('eyes','eyebrows','nose','mouth','hair')}) for i,depth in enumerate(('light','medium','tan','dark'))]
        p=self.profile('tattoo',rows=rows)
        self.assertEqual(len(plan(p)),4)
        rows[1]['nose']=rows[0]['nose']
        with self.assertRaises(ValueError): plan(p)
    def test_resources(self):
        refs={'A':dict(path='a.png',sha256='a'*64,status='candidate')}
        require_resources(['A'],refs,False)
        with self.assertRaises(ValueError): require_resources(['A'],refs,True)
        with self.assertRaises(ValueError): require_resources(['B'],refs,False)
    def test_rules(self):
        report=rule_report({'BB-GFX-01':dict(status='PASS',evidenceSha256='a'*64)})
        self.assertEqual(len(report),46)
        self.assertEqual(report['BB-GFX-02']['status'],'NOT_RUN')
        with self.assertRaises(ValueError): rule_report({'BB-GFX-01':dict(status='PASS')})
        with self.assertRaises(ValueError): rule_report({'BB-GFX-02':dict(status='BLOCKED')})
    def test_cli_matrix(self):
        f=Fixture('test_four_assemblies_and_unchanged_files'); f.setUp()
        self.addCleanup(f.doCleanups)
        fixture=f.fixture
        rows=[]
        for i,s in enumerate(fixture.catalogue['scenario'][0]['scenarios']):
            row=dict(scenarioId=s['scenarioId'],skinDepth=('light','medium','tan','dark')[i],**{a:f'{a}-{i}' for a in ('eyes','eyebrows','nose','mouth','hair')})
            rows.append(row); s['matrixCase']=[s['scenarioId']]; s['variation']=row
        fixture.catalogue['scenario'][0]['matrix']=self.profile('tattoo',rows=rows)
        produce(fixture.root,fixture.commit(),fixture.manifest,'catalogue.json',f.output)
        report=json.loads((f.output/'composition-evidence.json').read_text())
        self.assertEqual(report['matrix']['coverageStatus'],'PASS')
        self.assertEqual(report['matrix']['compatibilityStatus'],'BLOCKED')
        self.assertEqual(report['matrix']['resourceBindingStatus'],'NOT_RUN')
        self.assertEqual(len(report['ruleStatuses']),46)
