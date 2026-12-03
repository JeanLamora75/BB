"""Reject cross-revision mouth mask substitutions."""
import copy
import unittest
from scripts.portraits.v2.matrix_binding import bind_mouth_masks

class MouthMaskBindingTests(unittest.TestCase):
    def setUp(self):
        self.refs={role:dict(path=f'B07-v2-{role}.png',sha256=str(i)*64)
                   for i,role in enumerate(('essential','opening','clearance'),1)}
        self.component=dict(componentId='B07',revision=2,
                            masks=[dict(ref,maskId=role) for role,ref in self.refs.items()])
        self.params=dict(essential=self.refs['essential'],opening=self.refs['opening'],
                         clearance={'mustache':self.refs['clearance']})

    def test_exact_revision(self):
        bind_mouth_masks(self.component,self.params)

    def test_shaved_control(self):
        bind_mouth_masks(self.component,dict(essential=self.refs['essential'],
                         opening=self.refs['opening'],clearance={}),shaved=True)

    def test_old_revision_path(self):
        params=copy.deepcopy(self.params)
        params['essential']['path']='B07-essential.png'
        with self.assertRaisesRegex(ValueError,'Mouth matrix mask mismatch: essential'):
            bind_mouth_masks(self.component,params)

    def test_wrong_opening_hash(self):
        params=copy.deepcopy(self.params)
        params['opening']['sha256']='0'*64
        with self.assertRaisesRegex(ValueError,'Mouth matrix mask mismatch: opening'):
            bind_mouth_masks(self.component,params,shaved=True)

    def test_wrong_clearance(self):
        params=copy.deepcopy(self.params)
        params['clearance']['mustache']['path']='B03-clearance.png'
        with self.assertRaisesRegex(ValueError,'Mouth matrix mask mismatch: clearance'):
            bind_mouth_masks(self.component,params)

    def test_undeclared_mask(self):
        self.component['masks'].pop()
        with self.assertRaisesRegex(ValueError,'Mouth matrix mask mismatch: clearance'):
            bind_mouth_masks(self.component,self.params)
