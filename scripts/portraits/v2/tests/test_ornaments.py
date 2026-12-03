import unittest
from PIL import Image
from scripts.portraits.v2.ornaments import compose_ornaments, Ornament, AnchorProfile, validate_coverage
from scripts.portraits.v2.occlusion import Layer

class OrnamentTests(unittest.TestCase):
    def setUp(self):
        self.base=Image.new('RGBA',(512,512),(100,80,60,255))
        self.ink=Image.new('RGBA',(512,512)); self.ink.putpixel((10,20),(200,180,30,255))
        self.mask=Image.new('L',(512,512)); self.mask.putpixel((10,20),255)
        self.protected=Image.new('L',(512,512))
        self.profile=AnchorProfile('human',1,'a'*64,{'ear-lobe-image-left':(10,20)})
        self.item=Ornament(Layer('ring','earrings',self.ink,self.mask),'ear-lobe-image-left',(10,20))
    def test_depth_and_unchanged_anatomy(self):
        hair=Image.new('RGBA',(512,512)); hair.putpixel((10,20),(30,20,10,255))
        context=[Layer('hair','hair',hair,self.mask)]
        before=self.base.tobytes()
        witness, result, order=compose_ornaments(self.base,context,[self.item],[('ring','hair')],self.protected,self.profile,('human',1,'a'*64))
        self.assertEqual(order,('ring','hair'))
        self.assertEqual(result.tobytes(),witness.tobytes())
        witness,result,order=compose_ornaments(self.base,context,[self.item],[('hair','ring')],self.protected,self.profile,('human',1,'a'*64))
        self.assertEqual(result.getpixel((10,20)),(200,180,30,255))
        self.assertEqual(result.getpixel((0,0)),witness.getpixel((0,0)))
        self.assertEqual(self.base.tobytes(),before)
    def test_invalid_anchor(self):
        bad=Ornament(self.item.layer,'unknown',(10,20))
        with self.assertRaises(ValueError): compose_ornaments(self.base,[],[bad],[],self.protected,self.profile,('human',1,'a'*64))
        with self.assertRaises(ValueError): compose_ornaments(self.base,[],[self.item],[],self.protected,self.profile,('human',2,'a'*64))
    def test_ambiguous_overlap_rejected(self):
        with self.assertRaises(ValueError): compose_ornaments(self.base,[Layer('hair','hair',self.ink,self.mask)],[self.item],[],self.protected,self.profile,('human',1,'a'*64))
    def test_alpha_leak_rejected(self):
        self.ink.putpixel((0,0),(1,2,3,1))
        with self.assertRaises(ValueError): compose_ornaments(self.base,[],[self.item],[],self.protected,self.profile,('human',1,'a'*64))
    def test_matrix_missing_and_duplicate(self):
        expected=[('ring','hair-front'),('ring','hair-back')]
        self.assertEqual(validate_coverage(expected,expected),2)
        with self.assertRaises(ValueError): validate_coverage(expected,expected[:1])
        with self.assertRaises(ValueError): validate_coverage(expected,[expected[0],expected[0]])
