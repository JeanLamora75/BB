import unittest
from PIL import Image
from scripts.portraits.v2.mouth_repair import repair
from scripts.portraits.v2.hair import compose_facial_hair

class MouthRepairTests(unittest.TestCase):
    def setUp(self):
        self.mouth=Image.new('RGBA',(512,512))
        self.mouth.putpixel((10,10),(120,80,40,128))
        self.mouth.putpixel((11,10),(50,40,30,128))
        self.essential=Image.new('L',(512,512))
        self.essential.putpixel((10,10),255)
        self.essential.putpixel((11,10),255)
        self.opening=Image.new('L',(512,512))
        self.opening.putpixel((10,10),255)
    def test_local_alpha_only(self):
        before=self.mouth.tobytes()
        fixed,count=repair(self.mouth,self.essential,self.opening)
        self.assertEqual(count,1)
        self.assertEqual(fixed.getpixel((10,10)),(120,80,40,255))
        self.assertEqual(fixed.getpixel((11,10)),(50,40,30,128))
        self.assertEqual(self.mouth.tobytes(),before)
        self.assertEqual(repair(fixed,self.essential,self.opening)[1],0)
    def test_missing_texture_rejected(self):
        self.mouth.putpixel((10,10),(120,80,40,0))
        with self.assertRaises(ValueError):
            repair(self.mouth,self.essential,self.opening)
    def test_outside_essential_rejected(self):
        self.essential.putpixel((10,10),0)
        with self.assertRaises(ValueError):
            repair(self.mouth,self.essential,self.opening)
    def test_strict_composition_after_repair(self):
        fixed,_=repair(self.mouth,self.essential,self.opening)
        base=Image.new('RGBA',(512,512),(100,100,100,255))
        nose=Image.new('L',(512,512))
        hair=Image.new('RGBA',(512,512))
        hair.putpixel((10,10),(0,0,0,255))
        hair.putpixel((12,10),(0,0,0,255))
        out=compose_facial_hair(base,fixed,self.essential,self.opening,{'beard':hair},nose,{})
        self.assertEqual(out.getpixel((10,10)),(120,80,40,255))
        self.assertEqual(out.getpixel((12,10)),(0,0,0,255))
