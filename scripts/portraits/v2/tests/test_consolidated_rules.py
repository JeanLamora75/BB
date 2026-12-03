import hashlib
import json
import unittest
from unittest.mock import patch
from scripts.portraits.v2.consolidated_rules import consolidate, CHECKS, PROTOCOL
from scripts.portraits.v2.matrix import RULES

class ConsolidatedRulesTests(unittest.TestCase):
    def setUp(self):
        self.base='evidence'
        self.state_path=self.base+'/resume.json'
        self.hair=dict(sourceCommit='a'*40,counts={'PASS':140,'FAIL':0,'BLOCKED':0,'NOT_RUN':0},
                       cases=[dict(status='PASS',outsideChanged=0,protectedChanged=0) for _ in range(140)])
        self.brow=dict(sourceCommit='a'*40,candidatePass=110,correctedOverlapCases=23,
                       cases=[dict(candidateStatus='PASS',remainingOverlap=0) for _ in range(110)])
        self.files={'hair-matrix-complete/matrix.json':self.hair,'brow-preflight/matrix.json':self.brow,
                    'hair-matrix-complete-archive-inventory.json':{},'brow-preflight-archive-inventory.json':{}}
        self.state=dict(publication='VERIFIED',artistic='PENDING_HUMAN',compatibility='BLOCKED',
                        evidencePath=self.base,sourceCommit='a'*40,evidenceCommit='b'*40,hashes={})
    def encoded(self,value):
        return json.dumps(value,sort_keys=True).encode()
    def json_blob(self,root,ref,path):
        if path==self.state_path: return self.state
        return self.files[path.removeprefix(self.base+'/')]
    def blob(self,root,ref,path):
        if path==PROTOCOL: return '\n'.join('| '+r+' |' for r in RULES).encode()
        return self.encoded(self.json_blob(root,ref,path))
    def run_report(self,*,rehash=True,remote_error=None):
        if rehash:
            self.state['hashes']={k:hashlib.sha256(self.encoded(v)).hexdigest() for k,v in self.files.items()}
        with patch('scripts.portraits.v2.consolidated_rules._json_blob',side_effect=self.json_blob), patch('scripts.portraits.v2.consolidated_rules._blob',side_effect=self.blob), patch('scripts.portraits.v2.consolidated_rules.verify_state',side_effect=remote_error) as remote:
            result=consolidate('.','c'*40,self.state_path)
            remote.assert_called_once_with('.',self.state,'c'*40)
            return result
    def test_complete_scoped_report(self):
        r=self.run_report()
        self.assertEqual(set(r['rules']),set(RULES))
        self.assertEqual(set(CHECKS),set(range(1,47)))
        self.assertEqual(r['certificationStatus'],'INCOMPLETE')
        self.assertEqual(r['matrixCounts'],dict(facialHair=140,eyebrows=110,correctedOverlaps=23))
        for rule in r['rules'].values():
            self.assertTrue(rule['reason'])
            self.assertTrue(rule['control'])
            if rule['status']=='PASS': self.assertTrue(rule['evidence'])
        self.assertEqual(r['rules']['BB-GFX-45']['status'],'PASS')
        self.assertEqual(r['rules']['BB-GFX-46']['status'],'BLOCKED')
        self.assertEqual(r['rules']['BB-GFX-12']['status'],'PENDING_HUMAN')
    def test_incomplete_hair(self):
        self.hair['cases'].pop()
        with self.assertRaisesRegex(ValueError,'Incomplete hair'): self.run_report()
    def test_incomplete_brows(self):
        self.brow['candidatePass']=109
        with self.assertRaisesRegex(ValueError,'Incomplete brow'): self.run_report()
    def test_hair_protected_pixels(self):
        self.hair['cases'][0]['protectedChanged']=1
        with self.assertRaisesRegex(ValueError,'Hair protection'): self.run_report()
    def test_brow_collision(self):
        self.brow['cases'][0]['remainingOverlap']=1
        with self.assertRaisesRegex(ValueError,'Brow protection'): self.run_report()
    def test_wrong_source(self):
        self.brow['sourceCommit']='d'*40
        with self.assertRaisesRegex(ValueError,'Matrix source'): self.run_report()
    def test_premature_approval(self):
        self.state['artistic']='approved'
        with self.assertRaisesRegex(ValueError,'approval state'): self.run_report()
    def test_unverified_publication(self):
        self.state['publication']='PENDING'
        with self.assertRaisesRegex(ValueError,'publication'): self.run_report()
    def test_remote_failure(self):
        with self.assertRaisesRegex(ValueError,'Remote mismatch'): self.run_report(remote_error=ValueError('Remote mismatch'))
    def test_altered_report_hash(self):
        self.run_report()
        self.hair['extra']='tampered'
        with self.assertRaisesRegex(ValueError,'Evidence mismatch'): self.run_report(rehash=False)
