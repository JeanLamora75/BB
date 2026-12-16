"""EXT-Q01: frozen archive integrity and isolated homologation, no production routing change."""
from pathlib import Path
import json
import sys
from copy import deepcopy
ROOT = Path.cwd()
sys.path.insert(0, str(ROOT))
from scripts.portraits.v2.por01.bundle import canonical, digest
from scripts.portraits.v2.por02.generator import Generator, CAT, MAN
from scripts.portraits.v2.por02.studio_generation import generator_for_identity, ACTIVE_HUMAN_MALE
REFS = {"orc":"658ba2e1d96f5e74b43437434c8888b0fa8f08026156622df00bb3fef07a9007","elf":"3261f6e7773a92f5f3618f2572d388f38cd79da9a7ff56644086a55f23dad3e7","dwarf":"9e78e1c0cb2f45734fb2b6b4f2d1766ae9582ea97ec7f2fbc02e1110c380f866"}
def archive(kind, sha):
    raw = (ROOT / "docs/architecture/por01/bundle" / f"{kind}-{sha}.json").read_bytes()
    assert digest(raw) == sha
    value = json.loads(raw)
    assert canonical(value) == raw
    return value
def main():
    old = archive("catalogue", CAT)
    manifest = archive("manifest", MAN)
    human = archive("catalogue", ACTIVE_HUMAN_MALE)
    assert len(human["species"][0]["compatibility"]["selections"]) == 860
    assert human["species"][0]["status"] == "homologated"
    assert len(manifest["resources"]) == 1660
    report = {}
    for race, sha in REFS.items():
        expected = deepcopy(old)
        expected["catalogueVersion"] = f"4-{race}-male-procedural-homologated"
        row = next(r for r in expected["species"] if (r["speciesId"], r["gender"]) == (race, "male"))
        row["status"] = "homologated"
        expected["species"] = [row]
        assert archive("catalogue", sha) == expected
        g = Generator(ROOT, sha, MAN)
        assert g.catalogue == expected
        assert "compatibility" not in row
        assert g.generate(race, "female")["diagnostics"][0]["code"] == "CATALOGUE_UNAVAILABLE"
        for other in REFS:
            if other != race:
                assert g.generate(other, "male")["diagnostics"][0]["code"] == "CATALOGUE_UNAVAILABLE"
        # Routing is intentionally not activated in EXT-DEV01.
        routed = generator_for_identity(ROOT, race, "male", "production")
        assert routed.provenance["catalogueSha256"] == CAT
        assert routed.generate(race, "male")["diagnostics"][0]["code"] == "NOT_HOMOLOGATED"
        report[race] = {"archive": sha, "references": sum(len(s["options"]) for s in row["slots"].values()), "status": "homologated", "routing": "blocked"}
    print(json.dumps({"EXT-Q01": "PASS", "resources": len(manifest["resources"]), "catalogues": report, "human": ACTIVE_HUMAN_MALE}, indent=2))
if __name__ == "__main__":
    main()
