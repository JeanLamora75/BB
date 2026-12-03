import copy
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from PIL import Image
from scripts.portraits.v2.contracts import validate, ContractError, NAMES
from scripts.portraits.v2.resolver import resolve, ResolutionError, write_resolved


class AcceptanceTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.git('init', '-q')
        self.git('config', 'user.email', 'test@example.invalid')
        self.git('config', 'user.name', 'Fixture')
        registry = self.root / 'scripts/portraits/v2/registry.json'
        registry.parent.mkdir(parents=True)
        shutil.copyfile(Path(__file__).resolve().parents[1] / 'registry.json', registry)
        source = self.png('original.png', 'RGBA', (1254, 1254))
        layer = self.png('layer.png', 'RGBA', (512, 512))
        mask = self.png('mask.png', 'L', (512, 512))
        self.reference = dict(templateId='human-male-png-v1', revision=1, sha256=source['sha256'])
        template = dict(schemaVersion=2, templateId=self.reference['templateId'], speciesId='human', gender='male', revision=1,
                        source=dict(source, nativeWidth=1254, nativeHeight=1254), canvas=dict(width=512,height=512),
                        anchorProfileId='anchor-v1', maskProfileId='mask-v1', paletteProfileId='palette-v1', status='candidate')
        component = dict(schemaVersion=2, componentId='T03', revision=1, categoryId='tattoo', status='candidate',
                         compatibleTemplates=[self.reference], layers=[dict(layer,slot='tattoo')], masks=[dict(mask,maskId='support')],
                         colorRoles=['personal-ink'], compositionStrategy='skin-overlay', validationProfile='rgba-layer')
        compatibility = dict(schemaVersion=2, profileId='compat-v1', revision=1, categories=['tattoo'], templates=[self.reference],
                             scenarios=[], variationAxes=[], coverage='targeted', exclusions=[], requiresApprovedResources=False, rules=[], expectedResults=[], evidence=[])
        self.catalogue = dict(templates=[template], components=[component], compatibility=[compatibility],
                              **{key:[dict(profileId=key+'-v1',revision=1)] for key in ('anchor','mask','palette','scenario')})
        self.manifest = dict(schemaVersion=2, productionId='T03-r1', componentId='T03', componentRevision=1,
                             templateId=self.reference['templateId'], mode='candidate', scenarioProfileId='scenario-v1',
                             compatibilityProfileId='compat-v1', outputProfile='standard', publicationPolicy='candidate-evidence')

    def git(self, *args):
        return subprocess.check_output(['git','-C',str(self.root),*args],stderr=subprocess.PIPE).decode().strip()

    def png(self, path, mode, size):
        Image.new(mode,size).save(self.root / path)
        return dict(path=path,sha256=hashlib.sha256((self.root/path).read_bytes()).hexdigest())

    def commit(self):
        (self.root/'catalogue.json').write_text(json.dumps(self.catalogue),encoding='utf-8')
        self.git('add','.')
        self.git('commit','-qm','fixture')
        return self.git('rev-parse','HEAD')

    def resolve(self):
        return resolve(self.root,self.commit(),self.manifest,'catalogue.json')

    def test_ac01_complete_single_candidate(self):
        result=self.resolve()
        self.assertEqual(result['component']['componentId'],'T03')
        self.assertEqual(result['sourceCommit'],self.git('rev-parse','HEAD'))
        path=self.root/'manifest.resolved.json'
        write_resolved(result,path)
        self.assertEqual(json.loads(path.read_text()),result)
        with self.assertRaises(FileExistsError):
            write_resolved(result,path)

    def test_ac02_wrong_template_sha(self):
        self.catalogue['templates'][0]['source']['sha256']='0'*64
        self.reference['sha256']='0'*64
        with self.assertRaisesRegex(ResolutionError,'SHA-256'):
            self.resolve()

    def test_ac03_missing_layer(self):
        (self.root/'layer.png').unlink()
        with self.assertRaisesRegex(ResolutionError,'Missing'):
            self.resolve()

    def test_ac03_missing_profile(self):
        self.catalogue['scenario']=[]
        with self.assertRaisesRegex(ResolutionError,'Missing or ambiguous'):
            self.resolve()

    def test_ac04_wrong_template_revision(self):
        self.catalogue['components'][0]['compatibleTemplates']=[dict(self.reference,revision=2)]
        with self.assertRaisesRegex(ResolutionError,'Template incompatible'):
            self.resolve()

    def test_ac04_wrong_compatibility_profile(self):
        self.catalogue['compatibility'][0]['categories']=['scar']
        with self.assertRaisesRegex(ResolutionError,'Compatibility profile mismatch'):
            self.resolve()

    def test_ac05_wrong_layer_dimensions(self):
        self.catalogue['components'][0]['layers']=[dict(self.png('layer.png','RGBA',(32,32)),slot='tattoo')]
        with self.assertRaisesRegex(ResolutionError,'Invalid PNG'):
            self.resolve()

    def test_ac05_wrong_mask_mode(self):
        self.catalogue['components'][0]['masks']=[dict(self.png('mask.png','RGBA',(512,512)),maskId='support')]
        with self.assertRaisesRegex(ResolutionError,'Invalid PNG'):
            self.resolve()

    def test_all_schemas_reject_unknown_version(self):
        for name in NAMES:
            with self.subTest(name=name), self.assertRaises(ContractError):
                validate(name,dict(schemaVersion=3))

    def test_homologation_rejects_candidate(self):
        self.manifest['mode']='homologation'
        with self.assertRaisesRegex(ResolutionError,'Approved resources required'):
            self.resolve()
