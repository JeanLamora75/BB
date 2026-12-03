"""Verify the integrity and scope of automatic rule evidence."""
import hashlib
import json
import unittest
from test_cli import CliTests as Fixture
from scripts.portraits.v2.cli import produce

class RuleEvidenceTests(unittest.TestCase):
    def setUp(self):
        f=Fixture('test_four_assemblies_and_unchanged_files')
        f.setUp()
        self.addCleanup(f.doCleanups)
        self.commit=f.commit
        self.f=f.fixture
        self.output=f.output

    def test_scoped_evidence_is_hashed(self):
        produce(self.f.root,self.commit,self.f.manifest,'catalogue.json',self.output)
        audit=json.loads((self.output/'composition-evidence.json').read_text())
        checks=audit['ruleStatuses']
        self.assertEqual(len(checks),46)
        passes={r for r,c in checks.items() if c['status']=='PASS'}
        self.assertEqual(passes,{'BB-GFX-03','BB-GFX-10','BB-GFX-13','BB-GFX-17','BB-GFX-35'})
        for rule in passes:
            check=checks[rule]
            path=self.output/check['evidencePath']
            digest=hashlib.sha256(path.read_bytes()).hexdigest()
            self.assertEqual(check['evidenceSha256'],digest)
            self.assertEqual(audit['outputHashes'][path.name],digest)
            self.assertTrue(check['scope'])
        proof=json.loads((self.output/'technical-rule-evidence.json').read_text())
        self.assertEqual(proof['sourceCommit'],audit['sourceCommit'])
        self.assertEqual(proof['inputHashes'],audit['inputHashes'])
        for name,digest in proof['outputHashes'].items():
            self.assertEqual(hashlib.sha256((self.output/name).read_bytes()).hexdigest(),digest)
        self.assertFalse(proof['checks']['artisticApproval'])
        self.assertFalse(proof['checks']['remotePublicationVerified'])
        self.assertEqual(checks['BB-GFX-12']['status'],'PENDING_HUMAN')
        self.assertEqual(checks['BB-GFX-45']['status'],'BLOCKED')
        self.assertEqual(checks['BB-GFX-46']['status'],'BLOCKED')
        self.assertEqual(checks['BB-GFX-18']['status'],'NOT_RUN')
        self.assertEqual(audit['artisticStatus'],'PENDING_HUMAN')
