import unittest
from PIL import Image, ImageChops
from scripts.portraits.v2.portrait_lab import ROOT, catalog, render, hair_palettes, ASSETS, palette_stops
from scripts.portraits.v2.lab_context import inventory, load_pair, safe_pilosity, colored_pilosity

class LabContextTests(unittest.TestCase):
    def test_inventory_and_real_color_resources(self):
        data = inventory(ROOT)
        self.assertEqual(len(data["pilosity"]),13)
        self.assertEqual(len(data["scars"]),12)
        for key, spec in data["pilosity"].items():
            groups = [spec["common"]] if "common" in spec else spec["faces"].values()
            for group in groups:
                for ref in group:
                    with self.subTest(model=key, layer=ref["layer"]):
                        layer, mask = load_pair(ROOT,ref)
                        for color in hair_palettes():
                            result = colored_pilosity(layer,mask,palette_stops(color))
                            self.assertEqual(result.getchannel("A").tobytes(),layer.getchannel("A").tobytes())
        for key, refs in data["scars"].items():
            for ref in refs:
                with self.subTest(scar=key,layer=ref["layer"]):
                    layer, mask = load_pair(ROOT,ref)
                    self.assertFalse(ImageChops.multiply(layer.getchannel("A"),mask.point([255]+[0]*255)).getbbox())

    def test_b07_v3_conservative_protection(self):
        entries = catalog()
        choice = dict(eyes="E02",eyebrows="S02",noses="N02",mouths="B07-v3",tattoo="",hair="")
        base = render(choice,entries)
        with Image.open(entries["mouths"]["B07-v3"]) as mouth, Image.open(ASSETS/"masks/noses/candidates/lot1-v3/N02-protection.png") as nose:
            layer, _ = load_pair(ROOT,inventory(ROOT)["pilosity"]["P02"]["common"][0])
            result = safe_pilosity(base,mouth,nose,[layer])
            self.assertNotEqual(base.tobytes(),result.tobytes())

    def test_render_contextual_models(self):
        from scripts.portraits.v2.lab_context import scar_options
        entries = catalog()
        choice = dict(eyes="E02",eyebrows="S02",noses="N02",mouths="B07-v3",tattoo="",hair="")
        for model in inventory(ROOT)["pilosity"]:
            with self.subTest(model=model):
                result = render(dict(choice,pilosity=model,beard_color="hair-07"),entries)
                self.assertEqual(result.size,(512,512))
        for scar in scar_options(ROOT):
            with self.subTest(scar=scar):
                self.assertEqual(render(dict(choice,scar=scar),entries).size,(512,512))

    def test_p06_b04_alternate_preserves_protection(self):
        entries = catalog()
        choice = dict(eyes="E02",eyebrows="S02",noses="N02",mouths="B04",tattoo="",hair="")
        base = render(choice,entries)
        with Image.open(entries["mouths"]["B04"]) as mouth, Image.open(ASSETS/"masks/noses/candidates/lot1-v3/N02-protection.png") as nose:
            protected=ImageChops.lighter(mouth.getchannel("A"),nose).point([0]+[255]*255)
            for color in ("", *hair_palettes()):
                with self.subTest(color=color):
                    result=render(dict(choice,pilosity="P06-v2",beard_color=color),entries)
                    self.assertNotEqual(base.tobytes(),result.tobytes())
                    for diff in ImageChops.difference(base,result).split():
                        self.assertFalse(ImageChops.multiply(diff,protected).getbbox())
