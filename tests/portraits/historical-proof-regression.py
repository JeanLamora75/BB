"""Regression for the historical equipment test, independent of the runtime."""
import json
import tempfile
import unittest
from copy import deepcopy
from pathlib import Path
from unittest.mock import patch

from PIL import Image
from scripts.portraits.v2.por01.bundle import (
    canonical, digest, local_bytes, runtime_resources, HISTORICAL_MANIFEST, HISTORICAL_TEST,
)
from scripts.portraits.v2.por01.graphics import validate_graphics
from scripts.portraits.v2.por02.studio_generation import ACTIVE_MALE, handle
from scripts.portraits.v2.por02.generator import Generator
from scripts.portraits.v2.por03.composer import Composer

ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = ROOT / "docs/architecture/por01/bundle"
MANIFEST = json.loads((ARCHIVE / f"manifest-{HISTORICAL_MANIFEST}.json").read_bytes())


class HistoricalProofRegression(unittest.TestCase):
    def test_exact_manifest_only_and_archived_proof(self):
        self.assertEqual(digest(canonical(MANIFEST)), HISTORICAL_MANIFEST)
        expected = MANIFEST["resources"][HISTORICAL_TEST]
        self.assertEqual(digest((ARCHIVE / "evidence" / f"test_lab_equipment-{expected}.py.txt").read_bytes()), expected)
        self.assertEqual(set(MANIFEST["resources"]) - set(runtime_resources(MANIFEST)), {HISTORICAL_TEST})
        modified = deepcopy(MANIFEST)
        modified["assetCommit"] = "0" * 40
        self.assertIn(HISTORICAL_TEST, runtime_resources(modified))

    def test_graphic_corruption_still_rejected(self):
        name = "assets/portraits/species/human/male/base/human-male-base-original.png"

        def corrupt(root, path):
            return b"corrupt" if path == name else local_bytes(root, path)

        with patch("scripts.portraits.v2.por02.generator.local_bytes", side_effect=corrupt):
            with self.assertRaisesRegex(ValueError, "RESOURCE_DIGEST_MISMATCH:" + name):
                Generator(ROOT, ACTIVE_MALE["human"], HISTORICAL_MANIFEST)

    def test_four_homologated_catalogues_and_batch(self):
        with tempfile.TemporaryDirectory() as tmp:
            stage = Path(tmp) / ".stage-regression"
            stage.mkdir()
            session = {"composer": Composer(ROOT), "generators": {}, "signature": None}
            for race in ACTIVE_MALE:
                with self.subTest(race=race):
                    self.assertTrue(handle({"action":"catalogue-reference","race":race,"gender":"male","mode":"production"}, session)["generationAllowed"])
                    response = handle({"action":"generate-master-batch","race":race,"gender":"male","mode":"production","stage":str(stage),"count":3 if race=="human" else 1}, session)
                    self.assertTrue(response["ok"], response)
                    self.assertEqual(len(response["items"]), 3 if race=="human" else 1)
                    for item in response["items"]:
                        self.assertTrue(item["ok"], item)
                        data = (stage / item["file"]).read_bytes()
                        self.assertEqual(digest(data), item["verification"]["pngSha256"])
                        with Image.open(stage / item["file"]) as image:
                            image.load()
                            self.assertEqual((image.mode,image.size), ("RGBA",(512,512)))
                            self.assertEqual(digest(image.tobytes()), item["verification"]["pixelSha256"])
                    config = response["items"][0]["config"]
                    generator = session["generators"][(race,"male","production")]
                    self.assertEqual(validate_graphics(config, generator.catalogue, generator.manifest, ROOT), [])
                    self.assertEqual(Composer(ROOT).compose({"config":config,"mode":"production","context":{}})["ok"], True)


if __name__ == "__main__":
    unittest.main(verbosity=2)
