import unittest
from PIL import Image, ImageChops
from scripts.portraits.v2.compositor import compose, contact_sheet, CompositionError
from scripts.portraits.v2.occlusion import Layer, assemble, OcclusionError

SIZE = (512, 512)

class BodyMarksTests(unittest.TestCase):
    def setUp(self):
        self.ink = Image.new('RGBA', SIZE)
        self.ink.putpixel((10, 10), (20, 30, 50, 128))
        self.ink.putpixel((11, 10), (20, 30, 50, 128))
        self.support = Image.new('L', SIZE)
        self.support.putpixel((10, 10), 255)
        self.support.putpixel((11, 10), 255)
        self.protected = Image.new('L', SIZE)

    def test_ac06_four_skin_tones_and_sheet(self):
        results = []
        for tone in [(235, 190, 160), (190, 140, 105), (130, 85, 55), (65, 40, 30)]:
            base = Image.new('RGBA', SIZE, (*tone, 255))
            before = base.tobytes(), self.ink.tobytes(), self.support.tobytes()
            witness, result = compose(base, [self.ink], self.support, 'skin-overlay')
            forbidden = ImageChops.invert(self.support)
            self.assertTrue(all(not ImageChops.multiply(ch, forbidden).getbbox() for ch in ImageChops.difference(witness, result).split()))
            self.assertNotEqual(witness.getpixel((10, 10)), result.getpixel((10, 10)))
            self.assertEqual(before, (base.tobytes(), self.ink.tobytes(), self.support.tobytes()))
            results.append(result)
        sheet = contact_sheet(results, 4)
        self.assertEqual(sheet.size, (1024, 1024))
        for i, result in enumerate(results):
            x, y = (i % 2)*512, (i // 2)*512
            self.assertEqual(sheet.crop((x,y,x+512,y+512)).tobytes(), result.tobytes())

    def test_ac06_alpha_leak_rejected(self):
        self.ink.putpixel((0,0), (0,0,0,1))
        with self.assertRaises(CompositionError):
            compose(Image.new('RGBA', SIZE), [self.ink], self.support, 'skin-overlay')

    def test_occlusions(self):
        base = Image.new('RGBA', SIZE, (170,120,90,255))
        tattoo = Layer('ink','tattoo',self.ink,self.support)
        for category in ('scar','hair','facial-hair','equipment'):
            with self.subTest(category=category):
                overlay = Image.new('RGBA', SIZE)
                overlay.putpixel((10,10),(220,80,40,255))
                other = Layer('front',category,overlay,self.support)
                edges = [] if category == 'scar' else [('ink','front')]
                result, order = assemble(base,[other,tattoo],edges,self.protected)
                self.assertEqual(order,('ink','front'))
                self.assertEqual(result.getpixel((10,10)),(220,80,40,255))
                self.assertNotEqual(result.getpixel((11,10)),base.getpixel((11,10)))
                self.assertEqual(result.getpixel((0,0)),base.getpixel((0,0)))

    def test_reverse_scar_priority_rejected(self):
        base = Image.new('RGBA',SIZE)
        layers = [Layer('ink','tattoo',self.ink,self.support),Layer('scar','scar',self.ink,self.support)]
        with self.assertRaises(OcclusionError):
            assemble(base,layers,[('scar','ink')],self.protected)

    def test_protected_pixel(self):
        base = Image.new('RGBA',SIZE,(100,80,60,255))
        self.protected.putpixel((10,10),255)
        result,_ = assemble(base,[Layer('ink','tattoo',self.ink,self.support)],[],self.protected)
        self.assertEqual(result.getpixel((10,10)),base.getpixel((10,10)))
        self.assertNotEqual(result.getpixel((11,10)),base.getpixel((11,10)))
