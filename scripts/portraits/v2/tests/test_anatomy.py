import unittest
from test_resolution import AcceptanceTests
from scripts.portraits.v2.resolver import ResolutionError
from scripts.portraits.v2.anatomy import validate_geometry
import json

class FantasyTests(unittest.TestCase):
    def setUp(self):
        f=AcceptanceTests('test_ac01_complete_single_candidate')
        f.setUp()
        self.addCleanup(f.doCleanups)
        self.f=f
        t=f.catalogue['templates'][0]
        t['speciesId']='fixture-species'
        t['gender']='fixture-gender'
        t['templateId']='fantasy-fixture'
        f.reference['templateId']=t['templateId']
        f.manifest['templateId']=t['templateId']
        c=f.catalogue['components'][0]
        c['categoryId']='fixture-appendage'
        c['anchors']=['appendage-root']
        c['layers'][0]['slot']='fixture-appendage'
        c['colorRoles']=[]
        f.catalogue['compatibility'][0]['categories']=['fixture-appendage']
        path=f.root/'scripts/portraits/v2/registry.json'
        registry=json.loads(path.read_text())
        category=next(x for x in registry['categories'] if x['categoryId']=='tattoo').copy()
        category.update(categoryId='fixture-appendage',familyId='fantasy-anatomy',allowedSlots=['fixture-appendage'],requiredAnchors=['appendage-root'],colorRoles=[],compositionStrategy='standard-overlay')
        registry['categories'].append(category)
        path.write_text(json.dumps(registry))
        c['compositionStrategy']='standard-overlay'
        self.profile=f.catalogue['anchor'][0]
        self.profile.update(templateId=t['templateId'],templateRevision=t['revision'],sourceSha256=t['source']['sha256'],coordinateSpace='png-512',points={'appendage-root':[100,200],'human-only':None},bounds=[0,0,512,512])
    def test_declarative_extension(self):
        result=self.f.resolve()
        self.assertEqual(result['geometry']['geometryStatus'],'PASS')
        self.assertEqual(result['geometry']['artisticStatus'],'PENDING_HUMAN')
    def test_wrong_profile_identity(self):
        self.profile['sourceSha256']='0'*64
        with self.assertRaises(ResolutionError): self.f.resolve()
    def test_missing_anchor(self):
        self.profile['points']['appendage-root']=None
        with self.assertRaises(ResolutionError): self.f.resolve()
    def test_outside_canvas(self):
        self.profile['points']['appendage-root']=[512,1]
        with self.assertRaises(ResolutionError): self.f.resolve()
    def test_wrong_coordinate_space(self):
        self.profile['coordinateSpace']='svg'
        with self.assertRaises(ResolutionError): self.f.resolve()
    def test_wrong_compatibility(self):
        self.f.catalogue['components'][0]['compatibleTemplates']=[]
        with self.assertRaises(ResolutionError): self.f.resolve()
