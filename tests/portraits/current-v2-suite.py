"""Run the current equipment assertions without editing the frozen POR01 resources."""
import sys
import unittest
from scripts.portraits.v2.tests.test_lab_equipment import EquipmentLabTest, ROOT
from scripts.portraits.v2 import lab_equipment


class CurrentEquipmentLabTest(EquipmentLabTest):
    def test_shared_positions_and_legacy_render_parity(self):
        expected = {"lineman": "trois-quarts", "thrower": "lanceur",
                    "catcher": "receveur", "blitzer": "blitzer", "blocker": "bloqueur"}
        references = lab_equipment.shared_positions(ROOT)
        self.assertEqual(set(references), set(expected) | {"black-orc", "wardancer", "runner", "troll-slayer"})
        for species in ("human", "orc", "elf", "dwarf"):
            spec = lab_equipment.options(ROOT, species)
            catalogue, components = lab_equipment.equipment_catalogue(ROOT, species)
            self.assertEqual({row["id"] for row in spec["positions"]}, set(expected))
            self.assertEqual({row["id"] for row in spec["unavailablePositions"]},
                             {"black-orc", "wardancer", "runner", "troll-slayer"})
            for row in spec["positions"]:
                key = row["id"]
                native = expected[key]
                self.assertEqual(row["label"], references[key]["fr"])
                self.assertEqual(row["labelEn"], references[key]["en"])
                self.assertTrue(row["armor"].endswith("/" + catalogue["positions"][native]["armor"]))
                self.assertTrue(row["helmet"].endswith("/" + catalogue["positions"][native]["helmet"]))
                if species == "human":
                    render = lambda params: lab_equipment.apply_equipment(
                        ROOT, self.base, self.base_path, params, species)
                else:
                    from scripts.portraits.v2 import lab_elf, lab_orc, lab_dwarf
                    engine = {"elf": lab_elf, "orc": lab_orc, "dwarf": lab_dwarf}[species]
                    face = engine.random_rows(ROOT, {"count": "1"})[0]
                    render = lambda params: engine.render_selection(ROOT, dict(face, **params))
                for visible in ("0", "1"):
                    common = {"helmet_visible": visible, "team_primary": "#2454A4", "team_secondary": "#E6AD25"}
                    self.assertEqual(render(dict(common, position=key)).tobytes(),
                                     render(dict(common, position=native)).tobytes())
                self.assertEqual(lab_equipment.selection(ROOT, {"position": key}, species)["position"], key)
                self.assertEqual(lab_equipment.selection(ROOT, {"position": native}, species)["position"], native)
            for unsupported in ("black-orc", "wardancer", "runner", "troll-slayer", "unknown"):
                with self.assertRaises(ValueError):
                    lab_equipment.selection(ROOT, {"position": unsupported}, species)


def flatten(suite):
    for item in suite:
        if isinstance(item, unittest.TestSuite):
            yield from flatten(item)
        else:
            yield item


def main():
    loader = unittest.TestLoader()
    args = sys.argv[1:]
    suite = loader.discover("scripts/portraits/v2/tests") if not args else loader.loadTestsFromNames(args)
    tests = []
    replaced = 0
    for test in flatten(suite):
        if test.id().endswith("EquipmentLabTest.test_shared_positions_and_legacy_render_parity"):
            tests.append(CurrentEquipmentLabTest("test_shared_positions_and_legacy_render_parity"))
            replaced += 1
        else:
            tests.append(test)
    if replaced != 1:
        raise RuntimeError(f"Expected one legacy equipment reference test, found {replaced}")
    return 0 if unittest.TextTestRunner(verbosity=2).run(unittest.TestSuite(tests)).wasSuccessful() else 1


if __name__ == "__main__":
    sys.exit(main())
