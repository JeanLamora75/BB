import unittest
from PIL import Image
from scripts.portraits.v2.equipment import resolve_variant, visible_layers, tint_team

class EquipmentTests(unittest.TestCase):
    def setUp(self):
        self.mapping={'blocker':'heavy'}
        self.variants=[dict(id='H1',profile='heavy',templateId='human-male',templateRevision=1,templateSha256='a'*64)]
    def test_explicit_mapping_and_template(self):
        self.assertEqual(resolve_variant('blocker',self.mapping,self.variants,('human-male',1,'a'*64))['id'],'H1')
        with self.assertRaises(ValueError): resolve_variant('unknown',self.mapping,self.variants,('human-male',1,'a'*64))
        with self.assertRaises(ValueError): resolve_variant('blocker',self.mapping,self.variants,('human-female',1,'a'*64))
        with self.assertRaises(ValueError): resolve_variant('blocker',self.mapping,self.variants*2,('human-male',1,'a'*64))
    def test_visibility_restores_exact_selection(self):
        layers=('hair','earring','armor','helmet','visor')
        before=tuple(layers)
        self.assertEqual(visible_layers(layers,True,('helmet','visor'),('hair','earring')),('armor','helmet','visor'))
        self.assertEqual(visible_layers(layers,False,('helmet','visor'),('hair','earring')),('hair','earring','armor'))
        self.assertEqual(layers,before)
    def test_unknown_visibility_reference(self):
        with self.assertRaises(ValueError): visible_layers(('helmet',),True,('helmet',),('unknown',))
    def test_two_colors_and_alpha(self):
        im=Image.new('RGBA',(512,512),(255,255,255,255))
        primary=Image.new('L',im.size); primary.putpixel((1,1),255)
        secondary=Image.new('L',im.size); secondary.putpixel((2,2),255)
        out=tint_team(im,primary,secondary,(200,30,40),(20,50,180))
        self.assertEqual(out.getpixel((1,1)),(200,30,40,255))
        self.assertEqual(out.getpixel((2,2)),(20,50,180,255))
        self.assertEqual(out.getpixel((0,0)),im.getpixel((0,0)))
        self.assertEqual(out.getchannel('A').tobytes(),im.getchannel('A').tobytes())
    def test_overlapping_masks_rejected(self):
        im=Image.new('RGBA',(512,512),(255,255,255,255))
        mask=Image.new('L',im.size,255)
        with self.assertRaises(ValueError): tint_team(im,mask,mask,(1,2,3),(4,5,6))
