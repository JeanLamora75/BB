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
        # Use an opaque committed template so palette masks affect real pixels.
        base=Image.new('RGBA',(1254,1254),(200,180,160,255))
        base.save(self.f.root/'original.png')
        source=self.f.catalogue['templates'][0]['source']
        source['sha256']=hashlib.sha256((self.f.root/'original.png').read_bytes()).hexdigest()
        self.f.reference['sha256']=source['sha256']
        mask=Image.new('L',(512,512))
        mask.putpixel((80,80),255)
        mask.save(self.f.root/'skin.png')
        self.skin_mask=dict(path='skin.png',sha256=hashlib.sha256((self.f.root/'skin.png').read_bytes()).hexdigest())
        self.palettes=[]
        self.f.catalogue['palette'][0]['skinPalettes']=self.palettes
        rows=[]
        for i,s in enumerate(self.profile['scenarios']):
            row=dict(scenarioId=s['scenarioId'],skinDepth=('light','medium','tan','dark')[i])
            palette=dict(paletteId='skin-'+row['skinDepth'],revision=1,skinDepth=row['skinDepth'],algorithm='luminance-tint-v1',
                         status='candidate',templateSha256=source['sha256'],mask=self.skin_mask,color=[160-i*30,140-i*25,120-i*20])
            self.palettes.append(palette)
            s['skinPalette']={'paletteId':palette['paletteId'],'revision':1}
            bindings={}
            for axis in ('eyes','eyebrows','nose','mouth','hair','hairBack'):
                name=f'{axis}-{i}'
                row[axis]=name
                path=name+'.png'
                im=Image.new('RGBA',(512,512))
                im.putpixel((60+len(bindings),60),(i*50,40,90,255))
                im.save(self.f.root/path)
                ref=dict(path=path,sha256=hashlib.sha256((self.f.root/path).read_bytes()).hexdigest())
                item=copy.deepcopy(self.f.catalogue['components'][0])
                category={'hair':'hair-front','hairBack':'hair-back'}.get(axis,axis)
                item.update(componentId=name,categoryId=category,layers=[dict(ref,slot=category)],masks=[],colorRoles=[])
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
        self.assertEqual(audit['matrix']['approvalBindingStatus'],'BLOCKED')
        self.assertEqual(audit['matrix']['compatibilityStatus'],'BLOCKED')
        self.assertEqual(len(audit['matrix']['skinDepthBindings']),4)
        self.assertEqual(len(audit['matrix']['headHairBindings']),4)
        colors=[]
        for i in range(4):
            with Image.open(self.output/f's{i}-witness.png') as witness, Image.open(self.output/f's{i}-candidate.png') as candidate:
                colors.append(witness.getpixel((80,80)))
                self.assertEqual(witness.getpixel((80,80)),candidate.getpixel((80,80)))
                self.assertEqual(witness.getpixel((81,80)),(200,180,160,255))
        self.assertEqual(len(set(colors)),4)
        self.assertNotIn((200,180,160,255),colors)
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

    def test_missing_skin_palette(self):
        del self.profile['scenarios'][0]['skinPalette']
        with self.assertRaisesRegex(ValueError,'Exact skin palette binding'):
            self.run_candidate()
        self.assertFalse(self.output.exists())
    def test_wrong_skin_depth(self):
        self.profile['scenarios'][0]['skinPalette']['paletteId']='skin-dark'
        with self.assertRaisesRegex(ValueError,'Skin depth palette mismatch'):
            self.run_candidate()
    def test_wrong_skin_palette_sha(self):
        self.palettes[0]['mask']=dict(self.skin_mask,sha256='0'*64)
        with self.assertRaisesRegex(ValueError,'SHA-256 mismatch'):
            self.run_candidate()
    def test_duplicate_skin_colors(self):
        self.palettes[1]['color']=self.palettes[0]['color']
        with self.assertRaisesRegex(ValueError,'Skin depth palettes must have distinct colors'):
            self.run_candidate()
    def test_wrong_skin_template(self):
        self.palettes[0]['templateSha256']='0'*64
        with self.assertRaisesRegex(ValueError,'Skin palette template mismatch'):
            self.run_candidate()
    def test_wrong_palette_revision(self):
        self.profile['scenarios'][0]['skinPalette']['revision']=2
        with self.assertRaisesRegex(ValueError,'Missing or ambiguous reference'):
            self.run_candidate()

    def test_missing_rear_binding(self):
        del self.profile['scenarios'][0]['matrixResources']['hairBack']
        with self.assertRaisesRegex(ValueError,'Incomplete tattoo bindings'):
            self.run_candidate()
        self.assertFalse(self.output.exists())

    def test_legacy_hair_category_rejected(self):
        next(c for c in self.f.catalogue['components'] if c['componentId']=='hair-0')['categoryId']='hair'
        with self.assertRaisesRegex(ValueError,'Matrix category mismatch'):
            self.run_candidate()

    def test_duplicate_rear_resource_rejected(self):
        s=self.profile['scenarios'][0]
        s['before'].append(s['before'][-1])
        with self.assertRaisesRegex(ValueError,'Rear hair layer must occur exactly once'):
            self.run_candidate()
