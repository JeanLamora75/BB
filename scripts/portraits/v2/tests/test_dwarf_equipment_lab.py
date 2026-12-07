"""Targeted smoke test of the dwarf equipment adapter."""
import unittest
from pathlib import Path
from PIL import ImageChops
from scripts.portraits.v2 import lab_dwarf, lab_equipment, species_catalog

ROOT = Path(__file__).resolve().parents[4]

class DwarfEquipmentLabTest(unittest.TestCase):
    def test_equipment(self):
        spec = species_catalog.catalog(ROOT, "dwarf")["species"][0]
        positions = spec["equipment"]["positions"]
        self.assertEqual(len(positions), 5)
        face = lab_dwarf.random_rows(ROOT, {"count":"1", "skin":"C03"})[0]
        base = lab_dwarf.render_selection(ROOT, face)
        data, components = lab_equipment.equipment_catalogue(ROOT, "dwarf")
        for item in components.values():
            with self.subTest(component=item["id"]):
                neutral = lab_equipment.component_layer(ROOT, item, ("", ""), "dwarf")
                for colors in (("#2050A0", ""), ("", "#A03020"), ("#2050A0", "#A03020")):
                    colored = lab_equipment.component_layer(ROOT, item, colors, "dwarf")
                    self.assertEqual(neutral.getchannel("A").tobytes(), colored.getchannel("A").tobytes())
                    self.assertNotEqual(neutral.tobytes(), colored.tobytes())
        for pos in positions:
            with self.subTest(position=pos["id"]):
                params = {"position":pos["id"], "helmet_visible":"1",
                          "team_primary":"#2050A0", "team_secondary":"#A03020"}
                neutral = lab_dwarf.render_selection(ROOT, {**face,"position":pos["id"]})
                colored = lab_dwarf.render_selection(ROOT, {**face,**params})
                self.assertEqual(colored.size,(512,512))
                self.assertIsNotNone(ImageChops.difference(neutral.convert("RGB"),colored.convert("RGB")).getbbox())
                self.assertIsNotNone(ImageChops.difference(base.convert("RGB"),neutral.convert("RGB")).getbbox())
                bare_head = lab_dwarf.render_selection(ROOT,{**face,**params,"helmet_visible":"0"})
                self.assertIsNotNone(ImageChops.difference(bare_head.convert("RGB"),colored.convert("RGB")).getbbox())
                row = lab_dwarf.random_rows(ROOT,{"count":"1",**params})[0]
                self.assertTrue(all(row[k]==v for k,v in params.items()))
        self.assertEqual(base.tobytes(),lab_dwarf.render_selection(ROOT,{**face,"position":""}).tobytes())

if __name__ == "__main__":
    unittest.main()
