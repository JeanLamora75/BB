"""New HOM-HUM-M-01 reference gate; no composition, mutation or historical replay."""
import argparse
import hashlib
import json
from pathlib import Path
import sys

OLD = "2880c4bd8b7d5d1b4037b839682f882cd72cad9ada6a84f66e3059d6f8b524f2"
MAN = "cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6"
NEW = "7d86c38838ff7de085a5aacc36b1f7956ca8a11abb6472423d860b920bc9302d"
CONTEXT = "scripts/portraits/v2/lab_context_inventory.json"
EXPECTED = {"eyebrows": 10, "eyes": 11, "hair": 13, "mouths": 10,
            "noses": 10, "pilosity": 13, "scar": 48, "tattoo": 10}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def archive(root, kind, expected):
    data = (root / "docs/architecture/por01/bundle" / f"{kind}-{expected}.json").read_bytes()
    require(sha(data) == expected, f"ARCHIVE_DIGEST_MISMATCH:{kind}")
    value = json.loads(data)
    require(canonical(value) == data, f"ARCHIVE_NOT_CANONICAL:{kind}")
    return value


def audit(root, metadata_only=False):
    old, manifest, current = archive(root, "catalogue", OLD), archive(root, "manifest", MAN), archive(root, "catalogue", NEW)
    expected_row = next(row for row in old["species"] if (row["speciesId"], row["gender"]) == ("human", "male"))
    for slot in expected_row["slots"].values():
        slot["options"] = [option for option in slot["options"] if option["artisticStatus"] == "validated"]
    expected = {**old, "catalogueVersion": "2-human-male-candidate", "species": [expected_row]}
    require(current == expected, "CATALOGUE_SCOPE_OR_REFERENCE_CHANGED")
    row = current["species"][0]
    require(row["status"] == "candidate", "UNQUALIFIED_ACTIVATION")
    require(current["resourceManifestSha256"] == MAN and current["assetCommit"] == manifest["assetCommit"], "MANIFEST_MISMATCH")
    slots = row["slots"]
    require({k: len(v["options"]) for k, v in slots.items()} == EXPECTED, "REFERENCE_COUNT")
    require(all(len({o["id"] for o in s["options"]}) == len(s["options"]) for s in slots.values()), "DUPLICATE_REFERENCE")
    mouths = {o["nativeId"] for o in slots["mouths"]["options"]}
    require("B07-v3" in mouths and not {"B07", "B07-v2"} & mouths, "HISTORICAL_MOUTH_ACTIVE")
    require(not row["palettes"]["skins"] and not row["palettes"]["iris"], "ORIGINAL_COLORS_CHANGED")
    require({o["id"] for o in row["palettes"]["hair"]} == {f"hair-{i:02}" for i in range(1, 13)}, "HAIR_PALETTE_CHANGED")
    resources = manifest["resources"]
    require(resources[row["template"]["id"]] == row["template"]["sha256"], "TEMPLATE_DIGEST")
    context_bytes = (root / CONTEXT).read_bytes()
    require(sha(context_bytes) == resources[CONTEXT], "CONTEXT_DIGEST")
    context = json.loads(context_bytes)
    refs = []
    specific = {}
    for model, spec in context["pilosity"].items():
        if "faces" in spec:
            specific[model] = [Path(p).name for p in spec["faces"]]
            groups = spec["faces"].values()
        else:
            groups = [spec["common"]]
        for group in groups:
            refs.extend(group)
    for group in context["scars"].values():
        refs.extend(group)
    require(all(ref[field] in resources for ref in refs for field in ("layer", "mask")), "CONTEXT_REFERENCE_ABSENT")
    historical = sorted(model for model, paths in specific.items() if "B07-v2-layer.png" in paths and "B07-v3-layer.png" not in paths)
    scars = [o["nativeId"] for o in slots["scar"]["options"]]
    historical_scars = sorted(s for s in scars if s.endswith("-B07"))
    unbound_scars = sorted(s for s in scars if s.rsplit("-", 1)[-1] in {"F01", "F02", "F03", "F04"})
    require(len(historical) == 8 and len(historical_scars) == 4 and len(unbound_scars) == 32, "REVIEW_SCOPE_CHANGED")
    if not metadata_only:
        sys.path.insert(0, str(root))
        from scripts.portraits.v2.por02.generator import Generator
        from scripts.portraits.v2.species_catalog import catalog
        # Native loader validates every resource SHA-256; no asset substitution or rendering.
        g = Generator(root, NEW, MAN)
        require(g.generate("human", "male", mode="production")["diagnostics"][0]["code"] == "NOT_HOMOLOGATED", "PRODUCTION_NOT_BLOCKED")
        require(g.generate("human", "female", mode="production")["diagnostics"][0]["code"] == "CATALOGUE_UNAVAILABLE", "FEMALE_SCOPE_LEAK")
        native = catalog(root, "human")["species"][0]
        native_slots = {s["key"]: s for s in native["slots"]}
        for key, slot in slots.items():
            approved = {(o["ref"], o["nativeId"]) for o in native_slots[key]["options"] if o["artisticStatus"] == "validated"}
            require({(o["id"], o["nativeId"]) for o in slot["options"]} == approved, f"NATIVE_APPROVAL_MISMATCH:{key}")
        require({p["id"] for p in native["palettes"]["hair"]} == {p["id"] for p in row["palettes"]["hair"]}, "NATIVE_PALETTE_MISMATCH")
    return {"scope": "human/male", "catalogueSha256": NEW, "manifestSha256": MAN,
            "references": EXPECTED, "total": sum(EXPECTED.values()), "contextEntries": len(refs),
            "resourceCount": len(resources), "nativeBytesAndEligibilityVerified": not metadata_only,
            "historicalMouthDonors": historical, "historicalScarVariants": historical_scars,
            "unboundScarVariants": unbound_scars, "limitations": context["limitations"],
            "compatibilityQualification": "OPEN", "activation": "BLOCKED", "rendered": False}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, default=Path.cwd())
    parser.add_argument("--metadata-only", action="store_true", help="Local structural audit only, not a native qualification")
    args = parser.parse_args()
    print(json.dumps(audit(args.root.resolve(), args.metadata_only), indent=2, ensure_ascii=False))
