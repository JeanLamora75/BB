import hashlib
import unittest
from PIL import Image
from test_cli import CliTests as Fixture
from scripts.portraits.v2.cli import produce

class StrategyIntegrationTests(unittest.TestCase):
    def setUp(self):
        f=Fixture('test_four_assemblies_and_unchanged_files')
        f.setUp()
        self.addCleanup(f.doCleanups)
        self.f=f.fixture
        self.output=f.output
        self.c=self.f.catalogue['components'][0]
        self.p=self.f.catalogue['scenario'][0]
        self.p['requiredCount']=1
        self.p['scenarios']=self.p['scenarios'][:1]
        self.s=self.p['scenarios'][0]
    def png(self,name,image):
        path=self.f.root/name
        image.save(path)
        return dict(path=name,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    def category(self,name,strategy,roles,validation='rgba-layer'):
        self.c.update(categoryId=name,compositionStrategy=strategy,colorRoles=roles,validationProfile=validation)
        self.c['layers'][0]['slot']=name
        self.f.catalogue['compatibility'][0]['categories']=[name]
    def anchored(self):
        self.category('earrings','anchored-overlay',[])
        self.c['anchors']=['ear-lobe-image-left']
        t=self.f.catalogue['templates'][0]
        self.f.catalogue['anchor'][0].update(templateId=t['templateId'],templateRevision=t['revision'],sourceSha256=t['source']['sha256'],coordinateSpace='png-512',points={'ear-lobe-image-left':[10,20]},bounds=[0,0,512,512])
        self.s['before']=[]
        self.s['edges']=[]
        self.s['protected']=self.png('protected.png',Image.new('L',(512,512)))
        self.s['strategyParameters']={'layerAnchors':['ear-lobe-image-left']}
    def palette(self):
        self.category('skin-palette','palette-transform',['skin'],'palette-mask')
        self.s['before']=[]
        base=Image.new('RGBA',(1254,1254),(200,180,160,255))
        self.f.catalogue['templates'][0]['source'].update(self.png('original.png',base))
        self.f.reference['sha256']=self.f.catalogue['templates'][0]['source']['sha256']
        self.c['layers'][0].update(self.png('layer.png',base.resize((512,512),Image.Resampling.LANCZOS)))
        self.c['masks'].append(dict(self.c['masks'][0],maskId='skin-mask'))
        self.s['strategyParameters']={'roleMasks':{'skin':'skin-mask'},'colors':{'skin':[100,80,60]},'algorithm':'luminance-tint-v1'}
    def run_candidate(self):
        return produce(self.f.root,self.f.commit(),self.f.manifest,'catalogue.json',self.output)
    def test_anchored(self):
        self.anchored()
        self.run_candidate()
        with Image.open(self.output/'s0-candidate.png') as im:
            self.assertEqual(im.getpixel((10,20)),(240,10,20,255))
    def test_anchor_outside_support(self):
        self.anchored()
        self.f.catalogue['anchor'][0]['points']['ear-lobe-image-left']=[11,20]
        with self.assertRaises(ValueError): self.run_candidate()
        self.assertFalse(self.output.exists())
    def test_palette(self):
        self.palette()
        self.run_candidate()
        with Image.open(self.output/'s0-candidate.png') as im:
            self.assertEqual(im.getpixel((11,20)),(200,180,160,255))
            self.assertNotEqual(im.getpixel((10,20)),(200,180,160,255))
    def test_palette_unauthorized_role(self):
        self.palette()
        self.s['strategyParameters']['roleMasks']={'hair':'skin-mask'}
        self.s['strategyParameters']['colors']={'hair':[100,80,60]}
        with self.assertRaises(ValueError): self.run_candidate()
        self.assertFalse(self.output.exists())
