"""Targeted integration tests for the five human equipment profiles."""
import unittest
from pathlib import Path
from PIL import Image, ImageChops
from scripts.portraits.v2 import lab_equipment, portrait_lab
from scripts.portraits.v2.lab_cache import LabCache, local_session

ROOT = Path(__file__).resolve().parents[4]


class EquipmentLabTest(unittest.TestCase):
    def setUp(self):
        self.base_path = ROOT / "assets/portraits/species/human/male/base/human-male-base-original.png"
        with Image.open(self.base_path) as source:
            self.base = source.resize((512, 512), Image.Resampling.LANCZOS)
        self.data, self.components = lab_equipment.equipment_catalogue(ROOT)

    def test_all_resources_and_render_variants(self):
        self.assertEqual(len(self.components), 10)
        self.assertEqual(len(lab_equipment.options(ROOT)["positions"]), 5)
        with local_session(LabCache(ROOT)):
            for position, pair in self.data["positions"].items():
                with self.subTest(position=position):
                    armor = self.components[pair["armor"]]
                    helmet = self.components[pair["helmet"]]
                    layers = [lab_equipment.component_layer(ROOT, item, ("", "")) for item in (armor, helmet)]
                    for item, neutral in zip((armor, helmet), layers):
                        colored = lab_equipment.component_layer(ROOT, item, ("#2454A4", "#E6AD25"))
                        self.assertEqual(neutral.getchannel("A").tobytes(), colored.getchannel("A").tobytes())
                        self.assertNotEqual(neutral.tobytes(), colored.tobytes())
                    hidden = lab_equipment.apply_equipment(ROOT, self.base, self.base_path,
                                {"position": position, "helmet_visible": "0"})
                    expected = Image.alpha_composite(self.base, layers[0])
                    self.assertEqual(hidden.tobytes(), expected.tobytes())
                    full = lab_equipment.apply_equipment(ROOT, self.base, self.base_path,
                                {"position": position, "helmet_visible": "1"})
                    self.assertEqual(full.tobytes(), Image.alpha_composite(hidden, layers[1]).tobytes())
                    colored = lab_equipment.apply_equipment(ROOT, self.base, self.base_path,
                                {"position": position, "team_primary": "#2454A4", "team_secondary": "#E6AD25"})
                    self.assertNotEqual(full.tobytes(), colored.tobytes())
                    support = ImageChops.lighter(layers[0].getchannel("A"), layers[1].getchannel("A"))
                    forbidden = support.point(lambda x: 255 if not x else 0)
                    for channel in ImageChops.difference(self.base, colored).split():
                        self.assertIsNone(ImageChops.multiply(channel, forbidden).getbbox())

    def test_lab_entrypoint_and_backward_compatibility(self):
        entries = {slot: {"": None} for slot in portrait_lab.SLOTS}
        selection = {slot: "" for slot in entries}
        legacy = portrait_lab.render(selection, entries, self.base_path)
        self.assertEqual(legacy.tobytes(), self.base.tobytes())
        equipped = portrait_lab.render({**selection, "position": "bloqueur",
                                       "helmet_visible": "0"}, entries, self.base_path)
        self.assertNotEqual(legacy.tobytes(), equipped.tobytes())

    def test_invalid_inputs(self):
        for params in ({"position": "unknown"}, {"helmet_visible": "yes"},
                       {"team_primary": "blue"}):
            with self.assertRaises(ValueError):
                lab_equipment.selection(ROOT, params)


if __name__ == "__main__":
    unittest.main()
