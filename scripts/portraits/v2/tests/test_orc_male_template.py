"""Qualification of the immutable orc male template, without composition."""
import hashlib
import io
import subprocess
import unittest
from pathlib import Path
from PIL import Image
from scripts.portraits.v2.contracts import read_json, validate
from scripts.portraits.v2.anatomy import validate_geometry
from scripts.portraits.v2.resolver import _resource, _blob

ROOT = Path(__file__).resolve().parents[4]
CAT = "scripts/portraits/v2/catalogues/orc-male-template-v1.json"
SOURCE = "assets/portraits/species/orc/male/base/orc-male-base-original.png"
DERIVED = "assets/portraits/species/orc/male/base/orc-male-base-rgba-v1.png"
EXPECTED = "4f94b586ed1b4aeb47b08f46625adf50b676188b98d80b83cf3953ccb1751f7a"
BLOB = "ca52a96893d82a8dc300101753117f5b2b4b1405"

class OrcTemplateQualification(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalogue = read_json(ROOT / CAT)
        cls.template, = cls.catalogue["templates"]
        cls.anchor, = cls.catalogue["anchor"]
        cls.commit = subprocess.check_output(
            ["git", "-C", str(ROOT), "rev-parse", "HEAD"], text=True).strip()
        cls.raw = _blob(ROOT, cls.commit, SOURCE)

    def test_contract(self):
        t = validate("template", self.template)
        self.assertEqual((t["templateId"], t["speciesId"], t["gender"], t["revision"]),
                         ("orc-male-png-v1", "orc", "male", 1))
        self.assertEqual(t["source"], dict(path=DERIVED, sha256=t["source"]["sha256"],
                                           nativeWidth=1254, nativeHeight=1254))
        self.assertEqual(t["canvas"], dict(width=512, height=512))
        self.assertEqual(t["status"], "candidate")
        for key in ("anchor", "mask", "palette"):
            self.assertEqual([p["profileId"] for p in self.catalogue[key]],
                             [t[key + "ProfileId"]])

    def test_integrity(self):
        self.assertEqual(len(self.raw), 2312306)
        self.assertEqual(hashlib.sha256(self.raw).hexdigest(), EXPECTED)
        self.assertEqual(hashlib.sha1(b"blob " + str(len(self.raw)).encode() +
                                      b"\0" + self.raw).hexdigest(), BLOB)
        self.assertEqual((ROOT / SOURCE).read_bytes(), self.raw)

    def test_png_rgba(self):
        _resource(ROOT, self.commit, self.template["source"], "RGBA", (1254, 1254))
        derived = _blob(ROOT, self.commit, DERIVED)
        self.assertEqual((ROOT / DERIVED).read_bytes(), derived)
        self.assertEqual(hashlib.sha256(derived).hexdigest(), self.template["source"]["sha256"])
        with Image.open(io.BytesIO(self.raw)) as im:
            im.verify()
        with Image.open(io.BytesIO(self.raw)) as im:
            im.load()
            self.assertEqual((im.format, im.mode, im.size), ("PNG", "RGB", (1254, 1254)))
            with Image.open(io.BytesIO(derived)) as rgba:
                rgba.load()
                self.assertEqual(rgba.tobytes(), im.convert("RGBA").tobytes())
                self.assertEqual(rgba.getchannel("A").getextrema(), (255, 255))
            self.assertEqual(im.resize((512, 512), Image.Resampling.LANCZOS).size, (512, 512))
        self.assertEqual(hashlib.sha256((ROOT / SOURCE).read_bytes()).hexdigest(), EXPECTED)

    def test_anchors(self):
        registry = validate("registry", read_json(ROOT / "scripts/portraits/v2/registry.json"))
        required = {a for c in registry["categories"] for a in c["requiredAnchors"]}
        self.assertEqual(len(required), 16)
        required |= {"tusk-root-image-left", "tusk-root-image-right"}
        self.assertEqual(set(self.anchor["points"]), required)
        self.assertEqual(len(required), 18)
        self.assertEqual(validate_geometry(self.template, self.anchor, required)["geometryStatus"], "PASS")
        self.assertEqual(self.anchor["normalization"], "resize-square-lanczos")
        for left, right in (("eye-image-left", "eye-image-right"),
                            ("tusk-root-image-left", "tusk-root-image-right")):
            self.assertLess(self.anchor["points"][left][0], self.anchor["points"][right][0])

if __name__ == "__main__":
    unittest.main()
