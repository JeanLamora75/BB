import unittest
from test_resolution import AcceptanceTests as Fixture
from scripts.portraits.v2.resolver import ResolutionError

class GeometryGateTests(unittest.TestCase):
    def setUp(self):
        f=Fixture('test_ac01_complete_single_candidate')
        f.setUp()
        self.addCleanup(f.doCleanups)
        self.f=f
        c=f.catalogue['components'][0]
        c['anchors']=['forehead-center']
        self.profile=f.catalogue['anchor'][0]
    def measured(self):
        t=self.f.catalogue['templates'][0]
        self.profile.update(templateId=t['templateId'],templateRevision=t['revision'],
            sourceSha256=t['source']['sha256'],coordinateSpace='png-512',
            points={'forehead-center':[100,200]},bounds=[50,100,450,512])
    def test_human_required_anchor_cannot_bypass_gate(self):
        with self.assertRaises(ResolutionError): self.f.resolve()
    def test_versioned_png_profile(self):
        self.measured()
        self.assertEqual(self.f.resolve()['geometry']['geometryStatus'],'PASS')
    def test_svg_profile_rejected(self):
        self.measured()
        self.profile['coordinateSpace']='svg'
        with self.assertRaises(ResolutionError): self.f.resolve()
    def test_point_outside_declared_bounds(self):
        self.measured()
        self.profile['points']['forehead-center']=[20,200]
        with self.assertRaises(ResolutionError): self.f.resolve()
    def test_missing_point(self):
        self.measured()
        self.profile['points']={}
        with self.assertRaises(ResolutionError): self.f.resolve()
    def test_wrong_source(self):
        self.measured()
        self.profile['sourceSha256']='0'*64
        with self.assertRaises(ResolutionError): self.f.resolve()
