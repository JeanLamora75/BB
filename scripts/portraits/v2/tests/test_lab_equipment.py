"""Targeted integration tests for the five human equipment profiles."""
import unittest
import io
import json
from threading import Thread
from http.server import HTTPServer
from urllib.parse import urlencode
from urllib.request import urlopen
from urllib.error import HTTPError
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

    def test_http_integration(self):
        server = HTTPServer(("127.0.0.1", 0), portrait_lab.handler())
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        origin = "http://127.0.0.1:" + str(server.server_port)

        def get(path, params=None):
            with urlopen(origin + path + ("?" + urlencode(params) if params else ""), timeout=30) as response:
                return response.read()

        try:
            species = json.loads(get("/api/species", {"species": "human"}))["species"][0]
            self.assertEqual(len(species["equipment"]["positions"]), 5)
            for name in ("orc", "dwarf"):
                other = json.loads(get("/api/species", {"species": name}))["species"][0]
                self.assertEqual(len(other["equipment"]["positions"]), 5)
            elf = json.loads(get("/api/species", {"species": "elf"}))["species"][0]
            self.assertEqual(len(elf["equipment"]["positions"]), 5)
            elf_choice = dict(eyes="E01", eyebrows="S01", noses="N01", mouths="B01", hair="NONE")
            for position in self.data["positions"]:
                params = dict(position=position, team_primary="#2454A4", team_secondary="#E6AD25")
                for visible in ("0", "1"):
                    with Image.open(io.BytesIO(get("/api/elf/render", dict(elf_choice, **params, helmet_visible=visible)))) as image:
                        self.assertEqual((image.mode, image.size), ("RGBA", (512, 512)))
                rows = json.loads(get("/api/elf/random", dict(count=2, **params)))
                self.assertEqual(len(rows), 2)
                for row in rows:
                    self.assertEqual(row["position"], position)
                    self.assertEqual(row["team_primary"], params["team_primary"])
                    with Image.open(io.BytesIO(get("/api/elf/render", row))) as image:
                        self.assertEqual(image.size, (512, 512))
            for position in self.data["positions"]:
                params = dict(position=position, team_primary="#2454A4", team_secondary="#E6AD25")
                rows = json.loads(get("/api/dwarf/random", dict(count=2, **params)))
                self.assertEqual(len(rows), 2)
                for row in rows:
                    self.assertEqual(row["position"], position)
                    self.assertEqual(row["team_primary"], params["team_primary"])
                    self.assertEqual(row["team_secondary"], params["team_secondary"])
                    for visible in ("0", "1"):
                        with Image.open(io.BytesIO(get("/api/dwarf/render", dict(row, helmet_visible=visible)))) as image:
                            self.assertEqual((image.mode, image.size), ("RGBA", (512, 512)))
            choice = dict(eyes="E01", eyebrows="S01", noses="N01", mouths="B01", tattoo="", hair="C02")
            def render(params):
                with Image.open(io.BytesIO(get("/api/render", params))) as image:
                    self.assertEqual((image.mode, image.size), ("RGBA", (512, 512)))
                    return image.copy()
            bare = render(choice)
            for position in self.data["positions"]:
                selected = dict(position=position, team_primary="#2454A4", team_secondary="#E6AD25")
                for visible in ("0", "1"):
                    params = dict(selected, helmet_visible=visible)
                    expected = lab_equipment.apply_equipment(ROOT, bare, self.base_path, params)
                    self.assertEqual(render(dict(choice, **params)).tobytes(), expected.tobytes())
                rows = json.loads(get("/api/random", dict(count=2, **selected)))
                self.assertEqual(len(rows), 2)
                for row in rows:
                    self.assertEqual(row["position"], position)
                    self.assertEqual(row["team_primary"], selected["team_primary"])
                    render(row)
            self.assertEqual(render(choice).tobytes(), bare.tobytes())
            with self.assertRaises(HTTPError) as error:
                get("/api/render", dict(choice, position="inconnu"))
            self.assertEqual(error.exception.code, 400)
            self.assertIn(b"equipmentFields", get("/"))
        finally:
            server.shutdown()
            worker.join(timeout=5)
            server.server_close()

    def test_shared_positions_and_legacy_render_parity(self):
        expected = {"lineman": "trois-quarts", "thrower": "lanceur",
                    "catcher": "receveur", "blitzer": "blitzer", "blocker": "bloqueur"}
        references = lab_equipment.shared_positions(ROOT)
        self.assertEqual(set(references), set(expected) | {"black-orc", "wardancer"})
        for species in ("human", "orc", "elf", "dwarf"):
            spec = lab_equipment.options(ROOT, species)
            catalogue, components = lab_equipment.equipment_catalogue(ROOT, species)
            self.assertEqual({row["id"] for row in spec["positions"]}, set(expected))
            self.assertEqual({row["id"] for row in spec["unavailablePositions"]},
                             {"black-orc", "wardancer"})
            for row in spec["positions"]:
                key = row["id"]
                native = expected[key]
                self.assertEqual(row["label"], references[key]["fr"])
                self.assertEqual(row["labelEn"], references[key]["en"])
                self.assertTrue(row["armor"].endswith("/" + catalogue["positions"][native]["armor"]))
                self.assertTrue(row["helmet"].endswith("/" + catalogue["positions"][native]["helmet"]))
                base_path = ROOT / f"assets/portraits/species/{species}/male/base/{species}-male-base-original.png"
                # The actual template path is recorded in the existing graphical catalogue.
                candidates = [p for p in (ROOT / f"assets/portraits/species/{species}/male").rglob("*.png")
                              if p.name == base_path.name]
                if not candidates or lab_equipment.sha256(lab_equipment.file_bytes(candidates[0])) != catalogue["templateSha256"]:
                    from scripts.portraits.v2 import lab_elf, lab_orc, lab_dwarf
                    engine = {"elf": lab_elf, "orc": lab_orc, "dwarf": lab_dwarf}[species]
                    face = engine.random_rows(ROOT, {"count": "1"})[0]
                    render = lambda params: engine.render_selection(ROOT, dict(face, **params))
                else:
                    base_path = candidates[0]
                    with Image.open(base_path) as source:
                        bare = source.convert("RGBA").resize((512, 512), Image.Resampling.LANCZOS)
                    render = lambda params: lab_equipment.apply_equipment(ROOT, bare, base_path, params, species)
                for visible in ("0", "1"):
                    common = {"helmet_visible": visible, "team_primary": "#2454A4", "team_secondary": "#E6AD25"}
                    self.assertEqual(render(dict(common, position=key)).tobytes(),
                                     render(dict(common, position=native)).tobytes())
                self.assertEqual(lab_equipment.selection(ROOT, {"position": key}, species)["position"], key)
                self.assertEqual(lab_equipment.selection(ROOT, {"position": native}, species)["position"], native)
            for unsupported in ("black-orc", "wardancer", "unknown"):
                with self.assertRaises(ValueError):
                    lab_equipment.selection(ROOT, {"position": unsupported}, species)

    def test_invalid_inputs(self):
        for params in ({"position": "unknown"}, {"helmet_visible": "yes"},
                       {"team_primary": "blue"}):
            with self.assertRaises(ValueError):
                lab_equipment.selection(ROOT, params)


if __name__ == "__main__":
    unittest.main()
