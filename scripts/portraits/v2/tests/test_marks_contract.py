import unittest
from PIL import Image
from scripts.portraits.v2.body_marks import validate_tattoo_axes, recolor_ink

class MarksContractTests(unittest.TestCase):
    def rows(self):
        return [{axis:f'{axis}-{i}' for axis in ('eyes','eyebrows','nose','mouth','hair')} for i in range(4)]
    def test_axes(self):
        self.assertEqual(validate_tattoo_axes(self.rows()),4)
    def test_duplicate_each_axis(self):
        for axis in ('eyes','eyebrows','nose','mouth','hair'):
            rows=self.rows()
            rows[1][axis]=rows[0][axis]
            with self.subTest(axis=axis), self.assertRaises(ValueError):
                validate_tattoo_axes(rows)
    def test_missing_axis_and_count(self):
        rows=self.rows(); del rows[0]['eyes']
        with self.assertRaises(ValueError): validate_tattoo_axes(rows)
        with self.assertRaises(ValueError): validate_tattoo_axes(self.rows()[:3])
    def test_ink_mask_preserves_alpha_and_unselected_pixels(self):
        im=Image.new('RGBA',(512,512),(100,80,60,128))
        mask=Image.new('L',im.size); mask.putpixel((1,1),128)
        before=im.tobytes()
        out=recolor_ink(im,mask,'tattoo','personal-ink',(200,100,50))
        self.assertEqual(out.getpixel((1,1)),(66,33,16,128))
        self.assertEqual(out.getpixel((0,0)),im.getpixel((0,0)))
        self.assertEqual(im.tobytes(),before)
        self.assertEqual(out.getchannel('A').tobytes(),im.getchannel('A').tobytes())
    def test_invalid_role_and_mask(self):
        im=Image.new('RGBA',(512,512))
        mask=Image.new('L',im.size,255)
        for category,role in [('tattoo','team-primary'),('scar','personal-ink'),('makeup','personal-ink'),('tattoo','personal-ink')]:
            with self.subTest(category=category,role=role), self.assertRaises(ValueError):
                recolor_ink(im,mask,category,role,(100,100,100))
