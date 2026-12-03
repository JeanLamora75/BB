"""Negative controls for compact Git provenance witnesses."""
import unittest
from scripts.portraits.v2.migration_inventory import git_hash,tree_digest,verify_tree_witness,verify_member,verify_active

class ProvenanceTests(unittest.TestCase):
    def setUp(self):
        self.data=b'original'
        self.sha=git_hash('blob',self.data)
        self.child=[dict(name='asset.png',mode='100644',sha=self.sha)]
        child_hash=tree_digest(self.child)
        top=[dict(name='assets',mode='040000',sha=child_hash)]
        self.root=tree_digest(top)
        self.trees={'':dict(sha=self.root,entries=top),'assets':dict(sha=child_hash,entries=self.child)}
    def test_tree_membership(self):
        verify_tree_witness(self.trees,self.root)
        verify_member(self.trees,'assets/asset.png',self.sha)
    def test_tampered_tree(self):
        self.child[0]['sha']='0'*40
        with self.assertRaisesRegex(ValueError,'tree digest mismatch'):
            verify_tree_witness(self.trees,self.root)
    def test_wrong_path(self):
        with self.assertRaisesRegex(ValueError,'member mismatch'):
            verify_member(self.trees,'assets/other.png',self.sha)
    def test_active_bytes_must_match(self):
        row=dict(destination='assets/asset.png',git_blob_sha=self.sha,bytes=len(self.data))
        self.assertEqual(len(verify_active(self.data,row)),64)
        with self.assertRaisesRegex(ValueError,'metadata mismatch'):
            verify_active(b'tampered',row)
