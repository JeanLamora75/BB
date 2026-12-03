import unittest
from PIL import Image
from scripts.portraits.v2.presentation import place, anchored, compose_presentation, evidence_sheet

class PresentationTests(unittest.TestCase):
    def setUp(self):
        self.base=Image.new('RGBA',(512,512))
        self.base.putpixel((20,20),(120,80,60,255))
        self.blank=Image.new('RGBA',(512,512))
        self.support=Image.new('L',(512,512))
        self.protected=Image.new('L',(512,512))
        self.protected.putpixel((20,20),255)
    def test_anchor_and_clipping(self):
        source=Image.new('RGBA',(3,3),(10,20,30,255))
        support=Image.new('L',(512,512),255)
        out=anchored(source,(1,1),(100,100),support)
        self.assertEqual(out.getchannel('A').getbbox(),(99,99,102,102))
        for point in ((0,0),(511,511)):
            with self.assertRaises(ValueError): anchored(source,(1,1),point,support)
    def test_support(self):
        source=Image.new('RGBA',(1,1),(10,20,30,255))
        with self.assertRaises(ValueError): anchored(source,(0,0),(1,1),self.support)
    def test_background_depth_and_source(self):
        background=Image.new('RGBA',(512,512),(5,6,7,255))
        support=Image.new('L',(512,512),255)
        before=self.base.tobytes()
        witness,out=compose_presentation(self.base,background,[],self.blank,support,self.protected)
        self.assertEqual(out.getpixel((20,20)),self.base.getpixel((20,20)))
        self.assertEqual(out.getpixel((0,0)),(5,6,7,255))
        self.assertEqual(witness.tobytes(),before)
        self.assertEqual(self.base.tobytes(),before)
    def test_protected_and_outside(self):
        layer=self.blank.copy(); layer.putpixel((20,20),(1,2,3,255))
        with self.assertRaises(ValueError): compose_presentation(self.base,self.blank,[layer],self.blank,Image.new('L',(512,512),255),self.protected)
        layer=self.blank.copy(); layer.putpixel((0,0),(1,2,3,255))
        with self.assertRaises(ValueError): compose_presentation(self.base,self.blank,[layer],self.blank,self.support,self.protected)
    def test_pillow_sheet(self):
        imgs=[Image.new('RGBA',(512,512),(i,2,3,255)) for i in range(4)]
        sheet=evidence_sheet(imgs)
        self.assertEqual(sheet.size,(1024,1024))
        for i,img in enumerate(imgs):
            x,y=i%2*512,i//2*512
            self.assertEqual(sheet.crop((x,y,x+512,y+512)).tobytes(),img.tobytes())
        with self.assertRaises(ValueError): evidence_sheet(imgs[:3])
