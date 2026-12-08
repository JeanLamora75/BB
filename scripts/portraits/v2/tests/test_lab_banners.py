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

    def test_perf01_pixel_equivalence_and_refresh(self):
        if not call(ROOT, "/api/banners/catalogue")[2]["ready"]:
            self.skipTest("H04 non installé localement")
        from scripts.teams.banners.renderer import BannerRenderer
        from scripts.teams.banners.perf_cache import CachedBannerRenderer
        reference = BannerRenderer(ROOT)
        cached = CachedBannerRenderer(ROOT)
        for args in (
            ("B01", "M09", "#812d29", "#c6aa75", "E001"),
            ("B01", "M09", "#802d29", "#c6aa75", "E001"),
            ("B01", "M09", "#802d29", "#c6aa75", "E049v"),
            ("B08", "M05", "#343b51", "#383e50", "E058v"),
            ("B08", "M05", "#343b51", "#383e50", None),
        ):
            a = reference.render(*args)
            b = cached.render(*args)
            self.assertEqual(a.tobytes(), b.tobytes())
            self.assertEqual(cached.render(*args).tobytes(), a.tobytes())
            # The cached image cannot be modified by a caller.
            b.putpixel((0, 0), (1, 2, 3, 4))
            self.assertEqual(cached.render(*args).tobytes(), a.tobytes())
        self.assertGreater(cached._result.cache_info().hits, 0)
        self.assertLessEqual(cached._shape.cache_info().currsize, 2)
        cached.clear()
        self.assertEqual(cached._result.cache_info().currsize, 0)
        p = {"shape": "B01", "motif": "M09", "primary": "#812d29", "secondary": "#c6aa75", "emblem": "E001"}
        first = call(ROOT, "/api/banners/render", p)
        self.assertEqual(first[0], 200)
        hits = lab.render_png.cache_info().hits
        self.assertEqual(first, call(ROOT, "/api/banners/render", p))
        self.assertEqual(lab.render_png.cache_info().hits, hits + 1)
        self.assertEqual(call(ROOT, "/api/banners/emblem", {"id": "E001"})[0], 200)
        self.assertEqual(call(ROOT, "/api/banners/catalogue")[2]["ready"], True)
        self.assertEqual(lab.render_png.cache_info().currsize, 0)
        self.assertEqual(lab.thumbnail.cache_info().currsize, 0)
        self.assertEqual(lab.session_renderer.cache_info().currsize, 0)

if __name__ == "__main__":
    unittest.main()
