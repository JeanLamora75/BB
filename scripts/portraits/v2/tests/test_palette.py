import unittest
from PIL import Image, ImageChops
from scripts.portraits.v2.palette import recolor

class PaletteTests(unittest.TestCase):
    def setUp(self):
        self.im=Image.new('RGBA',(512,512),(255,255,255,255))
        self.mask=Image.new('L',self.im.size)
        self.mask.putpixel((1,1),255)
    def test_all_roles_local_and_immutable(self):
        for role in ('skin','iris','hair','material','personal-ink','team-primary','team-secondary'):
            with self.subTest(role=role):
                before=self.im.tobytes()
                out=recolor(self.im,{role:self.mask},{role:(10,20,30)},[role])
                self.assertEqual(out.getpixel((1,1)),(10,20,30,255))
                self.assertEqual(self.im.tobytes(),before)
                self.assertTrue(all(not ImageChops.multiply(ch,ImageChops.invert(self.mask)).getbbox() for ch in ImageChops.difference(self.im,out).split()))
    def test_invalid_role_or_algorithm(self):
        with self.assertRaises(ValueError): recolor(self.im,{'skin':self.mask},{'skin':(1,2,3)},['hair'])
        with self.assertRaises(ValueError): recolor(self.im,{'skin':self.mask},{'skin':(1,2,3)},['skin'],algorithm='unknown')
    def test_overlap(self):
        with self.assertRaises(ValueError): recolor(self.im,{'a':self.mask,'b':self.mask},{'a':(1,2,3),'b':(4,5,6)},['a','b'])
    def test_alpha_and_hidden_rgb(self):
        self.im.putpixel((0,0),(12,34,56,0))
        self.im.putpixel((1,1),(255,255,255,128))
        self.mask.putpixel((1,1),128)
        out=recolor(self.im,{'iris':self.mask},{'iris':(1,2,3)},['iris'])
        self.assertEqual(out.getpixel((0,0)),(12,34,56,0))
        self.assertEqual(out.getpixel((1,1)),(1,2,3,128))
    def test_mask_outside_alpha(self):
        self.im.putpixel((1,1),(12,34,56,0))
        with self.assertRaises(ValueError): recolor(self.im,{'iris':self.mask},{'iris':(1,2,3)},['iris'])
    def test_two_independent_colors(self):
        second=Image.new('L',self.im.size); second.putpixel((2,2),255)
        out=recolor(self.im,{'team-primary':self.mask,'team-secondary':second},{'team-primary':(1,2,3),'team-secondary':(4,5,6)},['team-primary','team-secondary'])
        self.assertEqual(out.getpixel((1,1)),(1,2,3,255))
        self.assertEqual(out.getpixel((2,2)),(4,5,6,255))
