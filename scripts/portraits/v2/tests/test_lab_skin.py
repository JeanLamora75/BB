import unittest
from PIL import Image, ImageChops
from scripts.portraits.v2 import lab_skin
from scripts.portraits.v2.portrait_lab import ROOT, BASE, catalog, render

class LabSkinTests(unittest.TestCase):
    def test_real_base_all_palettes(self):
        with Image.open(BASE) as source:
            base=source.resize((512,512),Image.Resampling.LANCZOS)
        mask=lab_skin.candidate_mask(base)
        outside=mask.point([255]+[0]*255)
        self.assertTrue(mask.getbbox())
        self.assertEqual(len(lab_skin.palettes(ROOT)),15)
        outputs=set()
        for key in lab_skin.palettes(ROOT):
            with self.subTest(palette=key):
                result=lab_skin.tint(ROOT,BASE,base,key)
                self.assertEqual(result.getchannel("A").tobytes(),base.getchannel("A").tobytes())
                for diff in ImageChops.difference(base,result).split():
                    self.assertIsNone(ImageChops.multiply(diff,outside).getbbox())
                self.assertNotEqual(base.tobytes(),result.tobytes())
                outputs.add(result.tobytes())
        self.assertEqual(len(outputs),15)

    def test_real_combined_portraits(self):
        entries=catalog()
        choice=dict(eyes="E02",eyebrows="S02",noses="N02",mouths="B07-v3",tattoo="T04-v2",hair="C04")
        original=render(choice,entries)
        for key in lab_skin.palettes(ROOT):
            with self.subTest(palette=key):
                result=render(dict(choice,skin_color=key,pilosity="P02",beard_color="hair-07"),entries)
                self.assertEqual(result.size,(512,512))
                self.assertNotEqual(result.tobytes(),original.tobytes())

    def test_feature_color_candidates(self):
        entries=catalog()
        count=0
        for slot in ("eyes","noses","mouths"):
            for name,path in entries[slot].items():
                with Image.open(path) as layer:
                    mask=lab_skin.feature_mask(layer,slot)
                    outside=mask.point([255]+[0]*255)
                    for key in lab_skin.palettes(ROOT):
                        with self.subTest(slot=slot,asset=name,palette=key):
                            result=lab_skin.tint_feature(ROOT,layer,slot,key)
                            self.assertEqual(result.getchannel("A").tobytes(),layer.getchannel("A").tobytes())
                            for diff in ImageChops.difference(layer,result).split():
                                self.assertIsNone(ImageChops.multiply(diff,outside).getbbox())
                            if mask.getbbox():
                                self.assertNotEqual(result.tobytes(),layer.tobytes())
                            count+=1
        self.assertGreaterEqual(count,465)
