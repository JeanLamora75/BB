"""Prove local rendering parity, cache invalidation and no Git processes."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter
from unittest.mock import patch
from scripts.portraits.v2.lab_cache import LabCache, local_session, file_bytes, open_image
from scripts.portraits.v2 import lab_orc, lab_elf, lab_dwarf, portrait_lab
from scripts.portraits.v2.species_catalog import catalog

ROOT = Path(__file__).resolve().parents[4]


class LabCacheTest(unittest.TestCase):
    def test_invalidation(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            path = root / "example.txt"
            path.write_bytes(b"first")
            cache = LabCache(root)
            with local_session(cache):
                self.assertEqual(file_bytes(path), b"first")
                path.write_bytes(b"second")
                self.assertEqual(file_bytes(path), b"first")
                cache.clear()
                self.assertEqual(file_bytes(path), b"second")

    def test_copy_isolation(self):
        path = portrait_lab.BASE
        with local_session(LabCache(ROOT)):
            with open_image(path) as first:
                before = first.getpixel((0, 0))
                first.putpixel((0, 0), (1, 2, 3, 4))
            with open_image(path) as second:
                self.assertEqual(second.getpixel((0, 0)), before)
                self.assertEqual(second.format, "PNG")

    def test_pixel_parity_and_no_git(self):
        original = catalog(ROOT)["species"]
        cache = LabCache(ROOT)
        engines = {"orc": lab_orc, "elf": lab_elf, "dwarf": lab_dwarf}
        for spec in original:
            species = spec["speciesId"]
            row = {s["key"]: next((o["nativeId"] for o in s["options"] if o["ref"]),s["options"][0]["nativeId"]) for s in spec["slots"]}
            if species == "human":
                row.update(hair="C02", tattoo="", pilosity="", scar="")
                rows = [row, dict(row, hair_color="hair-07", brow_color="hair-07")]
                render = lambda r: portrait_lab.render(r, portrait_lab.catalog())
            else:
                engine = engines[species]
                if species == "orc":
                    rows = [dict(row,tusks="NONE"), dict(row,tusks="T06")]
                else:
                    rows = [dict(row,skin="C00"), dict(row,skin="C05",hair_color=spec["palettes"]["hair"][0]["id"],brow_color=spec["palettes"]["hair"][0]["id"],iris_color=spec["palettes"]["iris"][0]["id"])]
                    if species == "dwarf":
                        rows[1]["beard_color"] = spec["palettes"]["hair"][0]["id"]
                render = lambda r: engine.render_selection(ROOT,r)
            start = perf_counter()
            expected = [render(r).tobytes() for r in rows]
            baseline = perf_counter() - start
            with local_session(cache), patch("subprocess.check_output", side_effect=AssertionError("Git forbidden in Lab")):
                self.assertEqual(catalog(ROOT,species)["species"], [spec])
                start = perf_counter()
                self.assertEqual([render(r).tobytes() for r in rows], expected)
                cold = perf_counter() - start
                start = perf_counter()
                self.assertEqual([render(r).tobytes() for r in rows], expected)
                warm = perf_counter() - start
            print(f"{species}: reference={baseline:.3f}s local={cold:.3f}s warm={warm:.3f}s / {len(rows)} portraits")
