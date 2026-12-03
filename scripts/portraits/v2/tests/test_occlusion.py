import unittest
from PIL import Image
from scripts.portraits.v2.occlusion import Layer, OcclusionError, assemble

class OcclusionTests(unittest.TestCase):
    def setUp(self):
        self.base = Image.new("RGBA", (512,512), (20,30,40,255))
        self.ink = Image.new("RGBA", (512,512))
        self.ink.putpixel((1,1),(255,0,0,255))
        self.scar = Image.new("RGBA", (512,512))
        self.scar.putpixel((1,1),(0,255,0,255))
        self.support = Image.new("L",(512,512),255)
        self.protected = Image.new("L",(512,512))

    def test_scar_after_tattoo(self):
        layers = [Layer("s","scar",self.scar,self.support),Layer("t","tattoo",self.ink,self.support)]
        result, order = assemble(self.base,layers,[],self.protected)
        self.assertEqual(order,("t","s"))
        self.assertEqual(result.getpixel((1,1)),(0,255,0,255))

    def test_inverse_rejected(self):
        with self.assertRaises(OcclusionError):
            assemble(self.base,[Layer("s","scar",self.scar,self.support),Layer("t","tattoo",self.ink,self.support)],[("s","t")],self.protected)

    def test_cycle_rejected(self):
        with self.assertRaises(OcclusionError):
            assemble(self.base,[Layer("a","eyes",self.ink,self.support),Layer("b","nose",self.scar,self.support)],[("a","b"),("b","a")],self.protected)

    def test_protection(self):
        self.protected.putpixel((1,1),255)
        before=self.ink.tobytes()
        result,_=assemble(self.base,[Layer("t","tattoo",self.ink,self.support)],[],self.protected)
        self.assertEqual(result.tobytes(),self.base.tobytes())
        self.assertEqual(self.ink.tobytes(),before)

    def test_ambiguous_overlap(self):
        with self.assertRaises(OcclusionError):
            assemble(self.base,[Layer("a","eyes",self.ink,self.support),Layer("b","nose",self.scar,self.support)],[],self.protected)
