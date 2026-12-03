import unittest
from PIL import Image
from scripts.portraits.v2.eyebrows import adapt, rigid, require_matrix

class EyebrowTests(unittest.TestCase):
    def setUp(self):
        self.base=Image.new('RGBA',(512,512),(100,80,60,255))
        self.eyes=Image.new('RGBA',(512,512))
        self.eyes.putpixel((100,120),(20,30,40,255))
        self.left=Image.new('RGBA',(512,512))
        self.left.putpixel((100,100),(25,15,5,255))
        self.right=Image.new('RGBA',(512,512))
        self.right.putpixel((300,100),(50,40,30,128))
    def test_independent_translation(self):
        result=adapt(self.base,self.eyes,self.left,self.right,((100,100),(101,100),0),((300,100),(300,101),0))
        self.assertEqual(result.getpixel((101,100)),(25,15,5,255))
        self.assertEqual(result.getpixel((100,120)),(20,30,40,255))
        self.assertEqual(result.getpixel((300,100)),self.base.getpixel((300,100)))
        self.assertNotEqual(result.getpixel((300,101)),self.base.getpixel((300,101)))
    def test_eye_overlap_rejected(self):
        with self.assertRaises(ValueError):
            adapt(self.base,self.eyes,self.left,self.right,((100,100),(100,120),0),((300,100),(300,100),0))
    def test_rigid_rotation_and_texture(self):
        self.left.putpixel((101,100),(70,60,50,128))
        out=rigid(self.left,(100,100),(200,200),90)
        self.assertEqual(out.getpixel((200,200)),(25,15,5,255))
        self.assertEqual(out.getpixel((200,201)),(70,60,50,128))
        self.assertEqual(sorted(p for p in out.getdata() if p[3]),sorted(p for p in self.left.getdata() if p[3]))
    def test_clipping_rejected(self):
        self.left.putpixel((101,100),(70,60,50,128))
        with self.assertRaises(ValueError): rigid(self.left,(100,100),(511,511),0)
    def test_matrix_requires_all_eleven(self):
        ids=[f'E{i:02}' for i in range(1,12)]
        self.assertEqual(require_matrix(ids),11)
        with self.assertRaises(ValueError): require_matrix(ids[:-1])
        with self.assertRaises(ValueError): require_matrix(ids[:-1]+['E01'])
