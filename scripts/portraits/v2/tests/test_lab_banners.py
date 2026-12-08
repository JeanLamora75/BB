"""Targeted banner Lab smoke tests; real render tests require the local H04 delivery."""
import io
import json
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from scripts.portraits.v2 import lab_banners as lab

ROOT = Path(__file__).resolve().parents[4]

class Response:
    def json(self, data, status=200):
        self.result = status, "json", data

    def send_bytes(self, status, mime, body):
        self.result = status, mime, body

def call(root, route, params=None):
    handler = Response()
    lab.dispatch(handler, root, route, params or {})
    return handler.result

class BannerLabTest(unittest.TestCase):
    def test_missing_and_v5(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            self.assertFalse(call(root, "/api/banners/catalogue")[2]["ready"])
            self.assertEqual(call(root, "/api/banners/render")[0], 503)
            (root / lab.BASE).mkdir(parents=True)
            (root / lab.BASE / "catalogue.json").write_text(json.dumps({"catalogueVersion": 5}))
            self.assertFalse(call(root, "/api/banners/catalogue")[2]["ready"])
            self.assertEqual(call(root, "/api/banners/emblem", {"id": "E001"})[0], 503)

    def test_validation(self):
        c = {"shapes": [{"id": "B01"}], "motifs": [{"id": "M01"}], "emblems": [{"id": "E001"}]}
        p = {"shape": "B01", "motif": "M01", "primary": "#812d29", "secondary": "#c6aa75", "emblem": "E001"}
        self.assertEqual(lab.selection(c, p), p)
        for changes in ({"primary": "bad"}, {"emblem": "E999"}, {"shape": "../bad"}, {"extra": "1"}):
            with self.assertRaises(ValueError):
                lab.selection(c, {**p, **changes})
        self.assertEqual(call(ROOT, "/api/banners/nope")[0], 404)

    def test_page(self):
        status, mime, body = call(ROOT, "/banners")
        self.assertEqual(status, 200)
        self.assertIn(b"/api/banners/render", body)
        self.assertIn(b'id="controls"', body)

    def test_delivery(self):
        c = call(ROOT, "/api/banners/catalogue")[2]
        if not c["ready"]:
            self.skipTest("H04 non installé localement")
        self.assertEqual((len(c["shapes"]), len(c["motifs"]), len(c["emblems"])), (8, 10, 98))
        self.assertEqual(sum(e["variant"] for e in c["emblems"]), 10)
        for id in ("E001", "E049v", "E088"):
            status, mime, data = call(ROOT, "/api/banners/emblem", {"id": id})
            self.assertEqual(status, 200)
            with Image.open(io.BytesIO(data)) as im:
                self.assertEqual(im.mode, "RGBA")
                self.assertLessEqual(max(im.size), 128)
        p = {"shape": "B01", "motif": "M01", "primary": "#812d29", "secondary": "#c6aa75", "emblem": "E001"}
        for changes in ({}, {"shape": "B08", "motif": "M09", "emblem": "E049v", "primary": "#343b51", "secondary": "#383e50"}, {"shape": "B04", "motif": "M07", "emblem": ""}):
            status, mime, data = call(ROOT, "/api/banners/render", {**p, **changes})
            self.assertEqual((status, mime), (200, "image/png"))
            with Image.open(io.BytesIO(data)) as im:
                self.assertEqual((im.mode, im.size), ("RGBA", (1024, 1024)))

if __name__ == "__main__":
    unittest.main()
