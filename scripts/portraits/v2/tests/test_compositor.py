import unittest
from PIL import Image
from scripts.portraits.v2.compositor import compose, contact_sheet, CompositionError

class CompositionTests(unittest.TestCase):
    def setUp(self):
        self.base = Image.new('RGBA',(512,512),(40,50,60,255))
        self.layer = Image.new('RGBA',(512,512))
        self.layer.putpixel((10,20),(200,10,20,128))
        self.mask = Image.new('L',(512,512))
        self.mask.putpixel((10,20),255)
    def test_support_and_immutability(self):
        before = self.base.tobytes(), self.layer.tobytes(), self.mask.tobytes()
        for strategy in ('standard-overlay','skin-overlay'):
            witness, result = compose(self.base,[self.layer],self.mask,strategy)
            self.assertEqual(witness.tobytes(),before[0])
            self.assertNotEqual(result.getpixel((10,20)),witness.getpixel((10,20)))
            self.assertEqual(result.getpixel((11,20)),witness.getpixel((11,20)))
            self.assertEqual(before,(self.base.tobytes(),self.layer.tobytes(),self.mask.tobytes()))
    def test_outside_support(self):
        self.layer.putpixel((11,20),(1,2,3,255))
        with self.assertRaises(CompositionError): compose(self.base,[self.layer],self.mask,'skin-overlay')
    def test_invalid_inputs(self):
        for layer in (Image.new('RGB',(512,512)),Image.new('RGBA',(10,10))):
            with self.assertRaises(CompositionError): compose(self.base,[layer],self.mask,'standard-overlay')
        with self.assertRaises(CompositionError): compose(self.base,[self.layer],self.mask,'unknown')
    def test_four_real_assemblies(self):
        results=[]
        for n in range(4):
            base=Image.new('RGBA',(512,512),(n*50,50,60,255))
            results.append(compose(base,[self.layer],self.mask,'standard-overlay')[1])
        sheet=contact_sheet(results,4)
        self.assertEqual(sheet.size,(1024,1024))
        for n,result in enumerate(results):
            x=(n%2)*512; y=(n//2)*512
            self.assertEqual(sheet.crop((x,y,x+512,y+512)).tobytes(),result.tobytes())
        with self.assertRaises(CompositionError): contact_sheet(results[:3],4)
