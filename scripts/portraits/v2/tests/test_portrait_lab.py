import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from scripts.portraits.v2.lab_catalog import discover, approvals, preferred
from scripts.portraits.v2.portrait_lab import ROOT
from scripts.portraits.v2.portrait_lab import BASE, catalog, render, batch

class PortraitLabTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.entries = catalog()

    def test_reference(self):
        choice = dict(eyes="E01", eyebrows="S01", noses="N01", mouths="B01", tattoo="", hair="C02")
        image = render(choice, self.entries)
        self.assertEqual((image.mode, image.size), ("RGBA", (512, 512)))
        self.assertTrue(image.getbbox())

    def test_random_unique(self):
        rows = batch(self.entries, 50, seed=3)
        self.assertEqual(len({tuple(sorted(x.items())) for x in rows}), 50)
        self.assertEqual(rows, batch(self.entries, 50, seed=3))
        for row in rows:
            self.assertTrue(all(v in self.entries[k] for k,v in row.items()))

    def test_invalid(self):
        for count in (0, 51, True):
            with self.assertRaises(ValueError):
                batch(self.entries, count)
        choice = batch(self.entries, 1, seed=1)[0]
        choice["eyes"] = "../../unknown"
        with self.assertRaises(ValueError):
            render(choice, self.entries)

    def test_b07_versions_and_approval(self):
        for key in ("B07", "B07-v2", "B07-v3"):
            self.assertIn(key, self.entries["mouths"])
        verified = approvals(ROOT, self.entries)
        self.assertIn(("mouths", "B07-v3"), verified)
        pool = preferred(self.entries, verified)
        self.assertIn("B07-v3", pool["mouths"])
        self.assertNotIn("B07", pool["mouths"])
        self.assertNotIn("B07-v2", pool["mouths"])
        choice = dict(eyes="E02", eyebrows="S02", noses="N02", mouths="B07-v3", tattoo="T04-v2", hair="C04")
        self.assertEqual(render(choice, self.entries).size, (512, 512))
        old = render(dict(choice, mouths="B07"), self.entries)
        self.assertNotEqual(old.tobytes(), render(choice, self.entries).tobytes())

    def test_unapproved_new_revision_does_not_replace_baseline(self):
        entries = {"mouths": {"B07": Path("parts/mouths/B07-layer.png"),
                              "B07-v9": Path("parts/mouths/candidates/B07-v9-layer.png")}}
        self.assertEqual(list(preferred(entries, set())["mouths"]), ["B07"])
        self.assertEqual(preferred(entries, set(), True)["mouths"], {})

    def test_numeric_version_order(self):
        entries = {"mouths": {"B07-v2": Path("a"), "B07-v10": Path("b")}}
        verified = {("mouths", k) for k in entries["mouths"]}
        self.assertEqual(list(preferred(entries, verified)["mouths"]), ["B07-v10"])

    def test_owner_confirmed_inventory(self):
        verified = approvals(ROOT, self.entries)
        pool = preferred(self.entries, verified, True)
        for slot, count in {"eyes": 11, "eyebrows": 10, "noses": 10, "mouths": 10, "hair": 13}.items():
            self.assertEqual(len([key for key in pool[slot] if key]), count)
        self.assertIn("B07-v3", pool["mouths"])
        self.assertNotIn("B07-v2", pool["mouths"])
        self.assertEqual(len(batch(pool, 50, seed=5)), 50)

    def test_owner_approval_is_bound_to_bytes(self):
        import json
        from scripts.portraits.v2.lab_catalog import git_blob_digest
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            asset = root / "B01-layer.png"
            asset.write_bytes(b"original")
            folder = root / "docs/portraits/facial/confirmed"
            folder.mkdir(parents=True)
            data = {"type": "owner_confirmed_artistic_inventory", "items": [
                {"id": "B01", "slot": "mouths", "artistic": "validated_by_user",
                 "layer": asset.name, "git_blob_sha": git_blob_digest(asset)}]}
            (folder / "inventory.json").write_text(json.dumps(data), encoding="utf-8")
            entries = {"mouths": {"B01": asset}}
            self.assertEqual(approvals(root, entries), {("mouths", "B01")})
            asset.write_bytes(b"modified")
            self.assertEqual(approvals(root, entries), set())

    def test_hair_palette_and_original(self):
        from scripts.portraits.v2.portrait_lab import hair_palettes
        self.assertEqual(len(hair_palettes()), 12)
        choice = dict(eyes="E01", eyebrows="S01", noses="N01", mouths="B01", tattoo="", hair="C02")
        original = render(choice, self.entries)
        self.assertEqual(original.tobytes(), render(dict(choice, hair_color="", brow_color=""), self.entries).tobytes())
        with self.assertRaises(ValueError):
            render(dict(choice, hair_color="unknown"), self.entries)

    def test_real_color_matrix(self):
        from PIL import Image, ImageChops
        from scripts.portraits.v2.portrait_lab import ASSETS, hair_palettes, tint_hair
        total = 0
        for slot, expected in (("hair", 13), ("eyebrows", 10)):
            assets = [p for p in self.entries[slot].values() if p is not None]
            self.assertEqual(len(assets), expected)
            for path in assets:
                with Image.open(path) as original:
                    mask_path = ASSETS / "masks" / slot / "color-candidates" / path.name.replace("-layer", "-color-mask")
                    with Image.open(mask_path) as raw:
                        self.assertEqual((raw.mode, raw.size), ("L", (512,512)), str(mask_path))
                        support = ImageChops.darker(raw, original.getchannel("A")).point([0]+[255]*255)
                    for color in hair_palettes():
                        with self.subTest(asset=path.name, color=color):
                            result = tint_hair(original, path, slot, color)
                            self.assertEqual(result.getchannel("A").tobytes(), original.getchannel("A").tobytes())
                            for diff in ImageChops.difference(original, result).split():
                                self.assertIsNone(ImageChops.multiply(diff, ImageChops.invert(support)).getbbox())
                            self.assertNotEqual(original.tobytes(), result.tobytes())
                            total += 1
        self.assertEqual(total, 276)

    def test_reported_color_regression(self):
        choice = dict(eyes="E01", eyebrows="S01", noses="N01", mouths="B01", tattoo="", hair="C02")
        original = render(choice, self.entries)
        colored = render(dict(choice, hair_color="hair-07", brow_color="hair-07"), self.entries)
        self.assertNotEqual(original.tobytes(), colored.tobytes())
