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

    def geometry(self,points):
        self.c['anchors']=list(points)
        t=self.f.catalogue['templates'][0]
        self.f.catalogue['anchor'][0].update(templateId=t['templateId'],templateRevision=t['revision'],sourceSha256=t['source']['sha256'],coordinateSpace='png-512',points=points,bounds=[0,0,512,512])
    def pixel(self,name,mode,points):
        im=Image.new(mode,(512,512))
        for xy,color in points:
            im.putpixel(xy,color)
        return self.png(name,im)
    def test_facial_hair_cli(self):
        self.category('mustache','facial-hair',['hair'])
        self.geometry({'mouth-center':[10,10]})
        self.s['strategyParameters']={
            'mouth':self.pixel('mouth.png','RGBA',[((10,10),(220,210,200,255))]),
            'essential':self.pixel('essential.png','L',[((10,10),255)]),
            'opening':self.pixel('opening.png','L',[((10,10),255)]),
            'noseProtection':self.pixel('nose.png','L',[]),'clearance':{}}
        self.run_candidate()
        with Image.open(self.output/'s0-candidate.png') as im:
            self.assertEqual(im.getpixel((10,20)),(240,10,20,255))
            self.assertEqual(im.getpixel((10,10)),(220,210,200,255))
    def test_eyebrow_cli(self):
        self.category('eyebrows','adaptive-eyebrows',[])
        self.geometry({'brow-inner-image-left':[10,20],'brow-inner-image-right':[30,20]})
        self.c['layers'][0].update(self.pixel('layer.png','RGBA',[((10,20),(240,10,20,255)),((30,20),(240,10,20,255))]))
        self.c['masks'][0].update(self.pixel('mask.png','L',[((10,20),255),((30,20),255)]))
        self.s['strategyParameters']={'leftMask':self.pixel('left.png','L',[((10,20),255)]),'rightMask':self.pixel('right.png','L',[((30,20),255)]),'eyes':self.pixel('eyes.png','RGBA',[((10,22),(10,10,10,255))]),'left':{'source':[10,20],'angle':0},'right':{'source':[30,20],'angle':0}}
        self.run_candidate()
        with Image.open(self.output/'s0-candidate.png') as im:
            self.assertEqual(im.getpixel((30,20)),(240,10,20,255))
            self.assertEqual(im.getpixel((10,22)),(10,10,10,255))
    def test_equipment_cli(self):
        self.category('helmet','equipment',[])
        self.geometry({'skull-top':[10,20]})
        t=self.f.catalogue['templates'][0]
        self.s['before']=[]
        self.s['edges']=[]
        self.s['protected']=self.pixel('protected.png','L',[])
        self.s['strategyParameters']={'position':'blocker','mapping':{'blocker':'heavy'},'variants':[{'profile':'heavy','templateId':t['templateId'],'templateRevision':t['revision'],'templateSha256':t['source']['sha256'],'componentId':self.c['componentId'],'componentRevision':self.c['revision']}],'helmetVisible':True,'helmetLayers':['candidate-0'],'occludedLayers':[]}
        self.run_candidate()
        with Image.open(self.output/'s0-candidate.png') as im:
            self.assertEqual(im.getpixel((10,20)),(240,10,20,255))

    def test_shaved_control_and_candidate(self):
        import copy
        import json
        self.category('mustache','facial-hair',['hair'])
        self.geometry({'mouth-center':[10,10]})
        mouth=self.pixel('mouth.png','RGBA',[((10,10),(220,210,200,255))])
        self.s['strategyParameters']={'mouth':mouth,
            'essential':self.pixel('essential.png','L',[((10,10),255)]),
            'opening':self.pixel('opening.png','L',[((10,10),255)]),
            'noseProtection':self.pixel('nose.png','L',[]),'clearance':{}}
        self.s['matrixCase']=['B01','T03']
        self.s['matrixResources']={'mouth':{'componentId':'B01','revision':1},
                                   'facialHair':{'componentId':'T03','revision':1}}
        item=copy.deepcopy(self.c)
        item.update(componentId='B01',categoryId='mouth',compositionStrategy='standard-overlay',
                    colorRoles=[],layers=[dict(mouth,slot='mouth')],anchors=[],
                    masks=[dict(self.s['strategyParameters'][role],maskId=role) for role in ('essential','opening')])
        self.f.catalogue['components'].append(item)
        control=copy.deepcopy(self.s)
        control.update(scenarioId='shaved',matrixCase=['B01','shaved'],
                       matrixResources={'mouth':{'componentId':'B01','revision':1}})
        self.p.update(requiredCount=2,scenarios=[self.s,control],
                      matrix={'profileId':'hair-test','revision':1,'kind':'facial-hair',
                              'mouths':['B01'],'states':['shaved','T03']})
        self.run_candidate()
        with Image.open(self.output/'shaved-shaved-control.png') as shaved, Image.open(self.output/'s0-witness.png') as witness:
            self.assertEqual(shaved.tobytes(),witness.tobytes())
        with Image.open(self.output/'s0-candidate.png') as im:
            self.assertEqual(im.getpixel((10,20)),(240,10,20,255))
        audit=json.loads((self.output/'composition-evidence.json').read_text())
        self.assertEqual(audit['shavedControlCount'],1)
        self.assertEqual(audit['scenarioCount'],1)
        self.assertEqual(audit['matrix']['resourceBindingStatus'],'PASS')
        self.assertIn('shaved-shaved-control.png',audit['outputHashes'])

    def helmet_with_context(self):
        self.category('helmet','equipment',['team-primary','team-secondary'])
        self.geometry({'skull-top':[10,20]})
        t=self.f.catalogue['templates'][0]
        self.c['layers'][0].update(self.pixel('layer.png','RGBA',[((10,20),(180,180,180,255)),((11,20),(120,120,120,255))]))
        self.c['masks'][0].update(self.pixel('mask.png','L',[((10,20),255),((11,20),255)]))
        for name,xy in [('primary',(10,20)),('secondary',(11,20))]:
            self.c['masks'].append(dict(self.pixel(name+'.png','L',[(xy,255)]),maskId=name))
        hair=dict(self.pixel('hair.png','RGBA',[((10,20),(30,60,90,255)),((11,20),(40,60,90,255))]),id='hair',category='hair',support=self.c['masks'][0])
        self.s['before']=[hair]
        self.s['edges']=[['hair','candidate-0']]
        self.s['protected']=self.pixel('protected.png','L',[])
        self.s['strategyParameters']={'position':'blocker','mapping':{'blocker':'heavy'},'variants':[{'profile':'heavy','templateId':t['templateId'],'templateRevision':t['revision'],'templateSha256':t['source']['sha256'],'componentId':self.c['componentId'],'componentRevision':self.c['revision']}],'helmetVisible':True,'helmetLayers':['candidate-0'],'occludedLayers':['hair'],'teamColors':{'colors':{'team-primary':[255,0,0],'team-secondary':[0,0,255]},'slots':{'helmet':{'team-primary':'primary','team-secondary':'secondary'}}}}
    def test_equipment_tinted_cli_and_removal_witness(self):
        self.helmet_with_context()
        self.run_candidate()
        with Image.open(self.output/'s0-candidate.png') as im, Image.open(self.output/'s0-witness.png') as witness:
            self.assertEqual(im.getpixel((10,20)),(180,0,0,255))
            self.assertEqual(im.getpixel((11,20)),(0,0,120,255))
            self.assertEqual(witness.getpixel((10,20)),(30,60,90,255))
            self.assertEqual(witness.getpixel((11,20)),(40,60,90,255))
    def test_equipment_invalid_tint_cli(self):
        self.helmet_with_context()
        self.s['strategyParameters']['teamColors']['slots']['helmet']['team-secondary']='primary'
        with self.assertRaises(ValueError): self.run_candidate()
        self.assertFalse(self.output.exists())
    def translated_eyebrows(self):
        self.category('eyebrows','adaptive-eyebrows',[])
        self.geometry({'brow-inner-image-left':[12,18],'brow-inner-image-right':[29,17]})
        self.c['layers'][0].update(self.pixel('layer.png','RGBA',[((10,20),(240,10,20,255)),((30,20),(20,30,240,255))]))
        self.c['masks'][0].update(self.pixel('mask.png','L',[((12,18),255),((29,17),255)]))
        self.s['strategyParameters']={'leftMask':self.pixel('left.png','L',[((10,20),255)]),'rightMask':self.pixel('right.png','L',[((30,20),255)]),'eyes':self.pixel('eyes.png','RGBA',[((10,20),(10,10,10,255)),((30,20),(20,20,20,255))]),'left':{'source':[10,20],'angle':0},'right':{'source':[30,20],'angle':0}}
    def test_independent_eyebrow_translations_cli(self):
        self.translated_eyebrows()
        self.run_candidate()
        with Image.open(self.output/'s0-candidate.png') as im, Image.open(self.output/'s0-witness.png') as witness:
            self.assertEqual(im.getpixel((12,18)),(240,10,20,255))
            self.assertEqual(im.getpixel((29,17)),(20,30,240,255))
            for xy in ((10,20),(30,20)):
                self.assertEqual(im.getpixel(xy),witness.getpixel(xy))
    def test_eyebrow_collision_after_translation_cli(self):
        self.translated_eyebrows()
        self.s['strategyParameters']['eyes']=self.pixel('eyes.png','RGBA',[((12,18),(10,10,10,255))])
        with self.assertRaises(ValueError): self.run_candidate()
        self.assertFalse(self.output.exists())
