"""Targeted smoke test of the shared Orc equipment adapter."""
import unittest
from pathlib import Path
from PIL import ImageChops
from scripts.portraits.v2 import lab_orc, lab_equipment, species_catalog

ROOT = Path(__file__).resolve().parents[4]

class OrcEquipmentLabTest(unittest.TestCase):
    def test_equipment(self):
        spec = species_catalog.catalog(ROOT, "orc")["species"][0]
        positions = spec["equipment"]["positions"]
        self.assertEqual(len(positions), 5)
        rows = lab_orc.random_rows(ROOT, {"count":"1"})
        face = rows[0]
        base = lab_orc.render_selection(ROOT, face)
        for pos in positions:
            with self.subTest(position=pos["id"]):
                params = {"position":pos["id"], "helmet_visible":"1",
                          "team_primary":"#2050A0", "team_secondary":"#A03020"}
                neutral = lab_orc.render_selection(ROOT, {**face,"position":pos["id"]})
                colored = lab_orc.render_selection(ROOT, {**face,**params})
                self.assertEqual(colored.size,(512,512))
                self.assertIsNotNone(ImageChops.difference(neutral.convert("RGB"),colored.convert("RGB")).getbbox())
                self.assertIsNotNone(ImageChops.difference(base.convert("RGB"),neutral.convert("RGB")).getbbox())
                bare_head = lab_orc.render_selection(ROOT,{**face,**params,"helmet_visible":"0"})
                self.assertIsNotNone(ImageChops.difference(bare_head.convert("RGB"),colored.convert("RGB")).getbbox())
                row = lab_orc.random_rows(ROOT,{"count":"1",**params})[0]
                self.assertTrue(all(row[k]==v for k,v in params.items()))
        self.assertIsNone(ImageChops.difference(base,lab_orc.render_selection(ROOT,{**face,"position":""})).getbbox())

if __name__ == "__main__":
    unittest.main()
