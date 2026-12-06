"""Smoke coverage for the four-species discovery contract."""
import unittest
from pathlib import Path
from scripts.portraits.v2.species_catalog import catalog

ROOT = Path(__file__).resolve().parents[4]

class SpeciesCatalogTest(unittest.TestCase):
    def test_four_species(self):
        data = catalog(ROOT)
        by_id = {s["speciesId"]:s for s in data["species"]}
        self.assertEqual(set(by_id), {"human","orc","elf","dwarf"})
        refs = []
        for s in by_id.values():
            self.assertEqual(s["gender"],"male")
            self.assertTrue(all(s["capabilities"].values()))
            for path in s["sources"]:
                self.assertTrue((ROOT/path).exists(), path)
            for slot in s["slots"]:
                self.assertTrue(slot["options"])
                refs.extend(o["ref"] for o in slot["options"] if o["ref"])
        self.assertEqual(len(refs),len(set(refs)))
        tusks = next(s for s in by_id["orc"]["slots"] if s["key"]=="tusks")
        self.assertEqual([o["id"] for o in tusks["options"]],["NONE",*[f"T{i:02}" for i in range(1,7)]])
        for key in ("elf","dwarf"):
            self.assertEqual(len(by_id[key]["palettes"]["skins"]),6)
        self.assertEqual(catalog(ROOT,"orc")["species"],[by_id["orc"]])
        with self.assertRaises(ValueError):
            catalog(ROOT,"unknown")
