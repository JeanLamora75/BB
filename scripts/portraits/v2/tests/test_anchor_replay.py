import unittest
from PIL import Image
from scripts.portraits.v2.anchor_replay import split, midpoint, replay_case
from scripts.portraits.v2.anchor_inventory import inventory
from scripts.portraits.v2.registry import load_registry

class AnchorReplayTests(unittest.TestCase):
    def setUp(self):
        self.base=Image.new('RGBA',(512,512),(190,170,150,255))
        self.eyes=Image.new('RGBA',(512,512))
        self.layer=Image.new('RGBA',(512,512))
        self.layer.putpixel((100,100),(20,30,40,255))
        self.layer.putpixel((300,100),(80,90,100,255))
        self.layer.putpixel((101,100),(90,80,70,0))
        self.template=dict(templateId='human',revision=1,source={'sha256':'a'*64})
        self.names=('mechanical-pivot-image-left','mechanical-pivot-image-right')
        self.profile=dict(templateId='human',templateRevision=1,sourceSha256='a'*64,
                          revision=1,coordinateSpace='png-512',bounds=[0,0,512,512],
                          sourcePoints=dict(zip(self.names,([100,100],[300,100]))),
                          points=dict(zip(self.names,([100,98],[301,99]))))
    def replay(self):
        return replay_case(self.base,self.eyes,self.layer,self.profile,self.template)
    def test_exact_partition_hidden_rgb(self):
        left,right=split(self.layer)
        self.assertEqual(left.getpixel((101,100)),(90,80,70,0))
        self.assertEqual(right.getpixel((300,100)),(80,90,100,255))
    def test_independent_translation(self):
        portrait,fixed=self.replay()
        self.assertEqual(fixed.getpixel((100,98)),(20,30,40,255))
        self.assertEqual(fixed.getpixel((301,99)),(80,90,100,255))
        self.assertEqual(portrait.getpixel((100,100)),self.base.getpixel((100,100)))
    def test_wrong_template(self):
        self.profile['sourceSha256']='b'*64
        with self.assertRaises(ValueError): self.replay()
    def test_wrong_pivot(self):
        self.profile['sourcePoints'][self.names[0]]=[101,100]
        with self.assertRaises(ValueError): self.replay()
    def test_fractional_translation(self):
        self.profile['points'][self.names[0]]=[100.5,98]
        with self.assertRaises(ValueError): self.replay()
    def test_excessive_translation(self):
        self.profile['points'][self.names[0]]=[100,80]
        with self.assertRaises(ValueError): self.replay()
    def test_opaque_eye_collision(self):
        self.eyes.putpixel((100,98),(1,2,3,255))
        with self.assertRaises(ValueError): self.replay()
    def test_missing_half(self):
        self.layer.putpixel((300,100),(0,0,0,0))
        with self.assertRaises(ValueError): self.replay()
    def test_registry_complete(self):
        reg=load_registry()
        rows=inventory(reg)
        self.assertEqual(set(r['categoryId'] for r in rows),set(reg.categories))
        self.assertEqual(len(rows),42)
        self.assertEqual(len(set(r['familyId'] for r in rows)),13)
        for row in rows:
            if row['requiredAnchors'] or row['componentSpecificAnchorsRequired']:
                self.assertEqual(row['semanticStatus'],'BLOCKED')
                self.assertEqual(row['missingSemanticEvidence'],row['requiredAnchors'])
