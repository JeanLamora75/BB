"""Gaze geometry must match the exact template and eye PNG revision."""
import copy
import unittest
from scripts.portraits.v2.matrix_binding import bind_gaze_geometry

class GazeBindingTests(unittest.TestCase):
    def setUp(self):
        self.template=dict(templateId='human',revision=1,source={'sha256':'a'*64})
        self.ref=dict(path='E01.png',sha256='b'*64)
        self.eyes=dict(componentId='E01',revision=2,layers=[self.ref])
        self.profile=dict(templateId='human',templateRevision=1,sourceSha256='a'*64,
                          revision=1,coordinateSpace='png-512',gazeId='E01',
                          gazeRevision=2,gazeSha256='b'*64,bounds=[0,0,512,512],
                          points={'brow-inner-image-left':[100,100],
                                  'brow-inner-image-right':[300,100]})
        self.params=dict(eyes=copy.deepcopy(self.ref),gazeGeometry=self.profile)

    def test_exact_identity(self):
        self.assertEqual(bind_gaze_geometry(self.template,self.eyes,self.params),self.profile['points'])

    def test_missing_profile(self):
        del self.params['gazeGeometry']
        with self.assertRaisesRegex(ValueError,'Missing gaze-specific'):
            bind_gaze_geometry(self.template,self.eyes,self.params)

    def test_cross_gaze(self):
        self.profile['gazeId']='E02'
        with self.assertRaisesRegex(ValueError,'identity mismatch'):
            bind_gaze_geometry(self.template,self.eyes,self.params)

    def test_old_revision(self):
        self.profile['gazeRevision']=1
        with self.assertRaisesRegex(ValueError,'identity mismatch'):
            bind_gaze_geometry(self.template,self.eyes,self.params)

    def test_wrong_png_hash(self):
        self.profile['gazeSha256']='c'*64
        with self.assertRaisesRegex(ValueError,'identity mismatch'):
            bind_gaze_geometry(self.template,self.eyes,self.params)

    def test_wrong_png_path(self):
        self.params['eyes']['path']='E02.png'
        with self.assertRaisesRegex(ValueError,'PNG mismatch'):
            bind_gaze_geometry(self.template,self.eyes,self.params)

    def test_wrong_template(self):
        self.profile['sourceSha256']='c'*64
        with self.assertRaisesRegex(ValueError,'exact template'):
            bind_gaze_geometry(self.template,self.eyes,self.params)

    def test_missing_anchor(self):
        del self.profile['points']['brow-inner-image-right']
        with self.assertRaisesRegex(ValueError,'Missing applicable'):
            bind_gaze_geometry(self.template,self.eyes,self.params)
