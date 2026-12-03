import unittest
from PIL import Image, ImageChops
from scripts.portraits.v2.strategies import tint_equipment_layers
from scripts.portraits.v2.compositor import CompositionError

class EquipmentTintBindingTest(unittest.TestCase):
    def setUp(self):
        self.layer=Image.new('RGBA',(512,512),(100,100,100,255))
        self.support=Image.new('L',(512,512),255)
        self.masks={k:Image.new('L',(512,512)) for k in ('p','s')}
        self.masks['p'].putpixel((1,1),255)
        self.masks['s'].putpixel((2,2),255)
        self.component=dict(colorRoles=['team-primary','team-secondary'],layers=[dict(slot='front')],masks=[dict(maskId=k) for k in self.masks])
        self.config=dict(colors={'team-primary':[255,0,0],'team-secondary':[0,0,255]},slots={'front':{'team-primary':'p','team-secondary':'s'}})
    def load(self,ref,mode,size):
        return self.masks[ref['maskId']]
    def run_tint(self):
        return tint_equipment_layers([self.layer],self.support,self.component,self.config,self.load)[0]
    def test_exact_mask_and_alpha(self):
        out=self.run_tint()
        self.assertEqual(out.getchannel('A').tobytes(),self.layer.getchannel('A').tobytes())
        self.assertEqual(out.getpixel((0,0)),self.layer.getpixel((0,0)))
        self.assertNotEqual(out.getpixel((1,1)),self.layer.getpixel((1,1)))
        self.assertNotEqual(out.getpixel((2,2)),self.layer.getpixel((2,2)))
        self.assertEqual(out.getpixel((1,1))[2],0)
        self.assertEqual(out.getpixel((2,2))[0],0)
    def test_outside_support(self):
        self.support.putpixel((1,1),0)
        with self.assertRaises(CompositionError): self.run_tint()
    def test_reused_mask(self):
        self.config['slots']['front']['team-secondary']='p'
        with self.assertRaises(CompositionError): self.run_tint()
    def test_unknown_slot(self):
        self.config['slots']['rear']=self.config['slots'].pop('front')
        with self.assertRaises(CompositionError): self.run_tint()
    def test_unauthorized_role(self):
        self.component['colorRoles']=['team-primary']
        with self.assertRaises(CompositionError): self.run_tint()
