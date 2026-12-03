import unittest
from PIL import Image
from scripts.portraits.v2.hair import compose_facial_hair, matrix, compose_head_hair

class HairTests(unittest.TestCase):
    def setUp(self):
        self.base=Image.new('RGBA',(512,512),(100,80,60,255))
        self.mouth=Image.new('RGBA',(512,512))
        self.mouth.putpixel((10,10),(220,210,200,255))
        self.essential=Image.new('L',(512,512)); self.essential.putpixel((10,10),255)
        self.opening=self.essential.copy()
        self.nose=Image.new('L',(512,512)); self.nose.putpixel((11,10),255)
        self.hair=Image.new('RGBA',(512,512))
        for x in (10,11,12): self.hair.putpixel((x,10),(10,20,30,255))
    def test_protection_and_texture(self):
        before=self.hair.tobytes()
        out=compose_facial_hair(self.base,self.mouth,self.essential,self.opening,{'mustache':self.hair},self.nose,{})
        self.assertEqual(out.getpixel((10,10)),(220,210,200,255))
        self.assertEqual(out.getpixel((11,10)),self.base.getpixel((11,10)))
        self.assertEqual(out.getpixel((12,10)),(10,20,30,255))
        self.assertEqual(self.hair.tobytes(),before)
    def test_fused_rejected(self):
        with self.assertRaises(ValueError):
            compose_facial_hair(self.base,self.mouth,self.essential,self.opening,{'historical-fused':self.hair},self.nose,{})
    def test_opening_must_be_opaque(self):
        self.mouth.putpixel((10,10),(220,210,200,128))
        with self.assertRaises(ValueError):
            compose_facial_hair(self.base,self.mouth,self.essential,self.opening,{},self.nose,{})
    def test_matrix(self):
        self.assertEqual(len(matrix(['B01','B02'],['shaved','P01','P02'])),6)
        with self.assertRaises(ValueError): matrix(['B01','B01'],['shaved'])
        with self.assertRaises(ValueError): matrix(['B01'],['P01'])
    def test_head_order(self):
        front=self.hair.copy()
        rear=Image.new('RGBA',(512,512),(1,2,3,255))
        out=compose_head_hair(self.base, rear, front)
        self.assertEqual(out.getpixel((12,10)),(10,20,30,255))
        self.assertEqual(out.getpixel((0,0)),self.base.getpixel((0,0)))
