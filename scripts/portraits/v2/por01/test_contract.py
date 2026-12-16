"""Contract compatibility checks against archived native selections, without rendering."""
import json
import unittest
from pathlib import Path
from scripts.portraits.v2.por01.bundle import build, canonical, digest
from scripts.portraits.v2.por01.graphics import validate_graphics
from scripts.portraits.v2.por01.validation import validate_player, validate_structure

ROOT = Path(__file__).resolve().parents[4]
PROOFS = ROOT / "docs/architecture/pl07-3/preuves"

class ContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalogue, cls.manifest = build(ROOT)

    def convert(self, species, native):
        row = next(r for r in self.catalogue["species"] if r["speciesId"] == species and r["gender"] == "male")
        components, palettes = {}, {}
        marks = {"scars": [], "tattoos": []}
        def ref(option):
            return {k: option[k] for k in ("id", "revision")}
        remaining = dict(native)
        for key, slot in row["slots"].items():
            value = remaining.pop(key, None)
            choice = None if value in ("", "NONE", None) else ref(next(o for o in slot["options"] if o["nativeId"] == value))
            if key in ("scar", "tattoo"):
                if choice:
                    marks["scars" if key == "scar" else "tattoos"].append(choice)
            else:
                components[key] = choice
        for role, family, slot in (("skin","skins",None), ("iris_color","iris","eyes"),
                ("hair_color","hair","hair"), ("brow_color","hair","eyebrows"),
                ("beard_color","hair","facial-hair" if species == "dwarf" else "pilosity")):
            value = remaining.pop(role, None)
            if value and (slot is None or components.get(slot) is not None):
                palettes[role] = ref(next(o for o in row["palettes"][family] if o["id"] == value))
        self.assertEqual(remaining, {}, "Unmapped native parameters")
        return {"schemaVersion":1,"identity":{"speciesId":species,"gender":"male","appearanceRevision":1},
                "template":row["template"],"components":components,"palettes":palettes,"markings":marks,
                "equipment":{"mode":"contextual"},"generation":{"mode":"historical-test","algorithmVersion":"unrecorded"},
                "provenance":{"catalogueId":self.catalogue["catalogueId"],"catalogueVersion":self.catalogue["catalogueVersion"],
                "catalogueSha256":digest(canonical(self.catalogue)),"resourceManifestSha256":digest(canonical(self.manifest)),
                "assetCommit":self.manifest["assetCommit"],"engineVersion":"historical-test","engineBuildId":"unrecorded"}}

    def check_native(self, species, native):
        config = self.convert(species, native)
        self.assertEqual(validate_graphics(config,self.catalogue,self.manifest,ROOT,production=False,verify_resources=False), [])
        return config

    def test_r2(self):
        report = json.loads((PROOFS/"r2-log-report.json").read_text())
        count = 0
        for species, data in report["species"].items():
            for n, native in enumerate(data["configurations"]):
                with self.subTest(species=species,n=n):
                    self.check_native(species,native)
                count += 1
        self.assertEqual(count,1000)

    def test_r3(self):
        rows = json.loads((PROOFS/"original/r3-corpus.json").read_text())
        self.assertEqual(len(rows),200)
        for n,species,native in rows:
            with self.subTest(n=n):
                self.check_native(species,native)

    def test_modes(self):
        self.assertEqual(validate_player({},permanent_paths=set()),[])
        self.assertEqual(validate_player({"portrait_path":"permanent"},permanent_paths={"permanent"}),[])
        self.assertEqual(validate_player({"portrait_path":"cache"},permanent_paths=set())[0]["code"],"UNREGISTERED_PERMANENT_PORTRAIT")
        self.assertEqual(validate_player({"portrait_path":"x","portrait_config":{}},permanent_paths=set())[0]["code"],"AMBIGUOUS_MODE")

    def test_structure_and_production(self):
        _,species,native = json.loads((PROOFS/"original/r3-corpus.json").read_text())[0]
        config = self.check_native(species,native)
        self.assertEqual(validate_graphics(config,self.catalogue,self.manifest,ROOT,production=False),[])
        self.assertIn("NOT_HOMOLOGATED",[e["code"] for e in validate_graphics(config,self.catalogue,self.manifest,ROOT,verify_resources=False)])
        for race in ("human","orc","elf","dwarf"):
            for gender in ("male","female"):
                config["identity"].update(speciesId=race,gender=gender)
                self.assertEqual(validate_structure(config),[])
                if gender=="female":
                    self.assertIn("CATALOGUE_UNAVAILABLE",[e["code"] for e in validate_graphics(config,self.catalogue,self.manifest,ROOT,production=False,verify_resources=False)])
        self.assertEqual(validate_player({"portrait_config":config,"race_id":"human","gender":"male"},permanent_paths=set())[0]["code"],"IDENTITY_MISMATCH")

    def test_negative_graphics(self):
        from copy import deepcopy
        _, species, native = json.loads((PROOFS/"original/r3-corpus.json").read_text())[1]
        baseline = self.convert(species, native)
        def codes(config, **kwargs):
            return {e["code"] for e in validate_graphics(config, self.catalogue, self.manifest, ROOT,
                production=False, verify_resources=False, **kwargs)}
        for key in ("eyes", "noses", "mouths"):
            config = deepcopy(baseline)
            del config["components"][key]
            self.assertIn("REQUIRED_COMPONENT", codes(config))
        config = deepcopy(baseline)
        config["components"]["tusks"] = None
        self.assertEqual(codes(config), set())
        config["components"]["eyebrows"] = None
        self.assertIn("SLOT_NOT_APPLICABLE", codes(config))
        config = deepcopy(baseline)
        config["components"]["eyes"]["revision"] = "unknown"
        self.assertIn("UNKNOWN_REFERENCE", codes(config))
        config = deepcopy(baseline)
        config["palettes"]["hair_color"] = {"id":"unknown","revision":"unknown"}
        self.assertIn("PALETTE_NOT_APPLICABLE", codes(config))
        config = deepcopy(baseline)
        config["provenance"]["catalogueSha256"] = "0"*64
        self.assertIn("HISTORICAL_REFERENCE_UNAVAILABLE", codes(config))
        config = deepcopy(baseline)
        config["generation"]["seed"] = "another-seed"
        self.assertEqual(codes(config), set())
        self.assertEqual(config["components"], baseline["components"])
        self.assertEqual(config["identity"], baseline["identity"])
        for team in ("old", "new"):
            player = {"race_id":species,"gender":"male","team_id":team,"portrait_config":config}
            self.assertEqual(validate_player(player, permanent_paths=set()), [])
        self.assertEqual(config["identity"]["appearanceRevision"], baseline["identity"]["appearanceRevision"])

    def test_missing_and_corrupt_local_resource(self):
        from tempfile import TemporaryDirectory
        from copy import deepcopy
        _,species,native = json.loads((PROOFS/"original/r3-corpus.json").read_text())[0]
        config = self.convert(species,native)
        manifest = {"assetCommit":self.manifest["assetCommit"],"resources":{"test.bin":digest(b"original")}}
        catalogue = deepcopy(self.catalogue)
        catalogue["resourceManifestSha256"] = digest(canonical(manifest))
        config["provenance"]["resourceManifestSha256"] = digest(canonical(manifest))
        config["provenance"]["catalogueSha256"] = digest(canonical(catalogue))
        with TemporaryDirectory() as root:
            def codes():
                return {e["code"] for e in validate_graphics(config,catalogue,manifest,root,production=False)}
            self.assertIn("HISTORICAL_RESOURCE_UNAVAILABLE", codes())
            (Path(root)/"test.bin").write_bytes(b"corrupt")
            self.assertIn("RESOURCE_DIGEST_MISMATCH", codes())
            (Path(root)/"test.bin").write_bytes(b"original")
            self.assertEqual(codes(), set())

    def test_palette_defaults_and_transition(self):
        from copy import deepcopy
        from scripts.portraits.v2.por01.validation import synchronize_palette_defaults, validate_transition
        rows = json.loads((PROOFS/"original/r3-corpus.json").read_text())
        _, species, native = next(r for r in rows if r[1] == "dwarf")
        original = self.convert(species, native)
        config = deepcopy(original)
        selected = config["palettes"]["hair_color"]
        del config["palettes"]["brow_color"]
        del config["palettes"]["beard_color"]
        synced = synchronize_palette_defaults(config)
        self.assertEqual(synced["palettes"]["brow_color"], selected)
        self.assertEqual(synced["palettes"]["beard_color"], selected)
        self.assertNotIn("brow_color", config["palettes"])
        self.assertEqual(synchronize_palette_defaults(original), original)
        self.assertEqual(validate_graphics(synced,self.catalogue,self.manifest,ROOT,production=False,verify_resources=False), [])
        before = {"race_id": species, "gender": "male", "team_id": "old", "portrait_config": original}
        after = deepcopy(before)
        after["team_id"] = "new"
        self.assertEqual(validate_transition(before,after,permanent_paths=set()), [])
        after["portrait_config"]["identity"]["appearanceRevision"] += 1
        self.assertEqual(validate_transition(before,after,permanent_paths=set())[0]["code"], "APPEARANCE_REVISION_MISMATCH")
        after["portrait_config"]["palettes"] = {}
        self.assertEqual(validate_transition(before,after,permanent_paths=set()), [])
        after["portrait_config"]["identity"]["appearanceRevision"] -= 1
        self.assertEqual(validate_transition(before,after,permanent_paths=set())[0]["code"], "APPEARANCE_REVISION_MISMATCH")

    def test_engine_revision(self):
        from copy import deepcopy
        from scripts.portraits.v2.por01.engine_revision import engine_identity, validate_engine
        identity = engine_identity(self.manifest)
        self.assertEqual(validate_engine(identity,self.manifest), [])
        self.assertEqual(validate_engine(dict(identity,engineBuildId="unknown"),self.manifest)[0]["code"],"ENGINE_REVISION_UNAVAILABLE")
        changed = deepcopy(self.manifest)
        source = next(p for p in changed["resources"] if p.startswith("scripts/portraits/v2/") and p.endswith(".py"))
        changed["resources"][source] = "0"*64
        self.assertNotEqual(engine_identity(changed),identity)
        self.assertTrue(validate_engine(identity,changed))

if __name__ == "__main__":
    unittest.main()
