import unittest
import test_cli
from scripts.portraits.v2.cli import produce
from scripts.portraits.v2.resolver import ResolutionError

class CISelectionTests(unittest.TestCase):
    def setUp(self):
        fixture = test_cli.CliTests('test_four_assemblies_and_unchanged_files')
        fixture.setUp()
        self.addCleanup(fixture.doCleanups)
        self.f = fixture.fixture
        self.commit = fixture.commit
        self.output = fixture.output

    def test_multi_candidate_array_rejected(self):
        with self.assertRaises((ResolutionError, AttributeError)):
            produce(self.f.root,self.commit,[self.f.manifest,self.f.manifest],'catalogue.json',self.output)
        self.assertFalse(self.output.exists())

    def test_plural_selector_rejected(self):
        manifest=dict(self.f.manifest, componentIds=['T03','T04'])
        with self.assertRaises(ResolutionError):
            produce(self.f.root,self.commit,manifest,'catalogue.json',self.output)
        self.assertFalse(self.output.exists())
