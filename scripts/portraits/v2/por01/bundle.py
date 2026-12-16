"""Freeze native options and local resources into a content-addressed candidate bundle."""
import hashlib
import json
from pathlib import Path
import subprocess
from ..species_catalog import catalog

BASE = "86860ffb82f7638aaeba1424a31b153bf7373a92"

def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")

def digest(data):
    return hashlib.sha256(data).hexdigest()

# The original manifest also included a test module, not imported by the
# production renderer. Its original bytes are retained in bundle/evidence.
# Only this exact archived snapshot is eligible; new manifests stay strict.
HISTORICAL_MANIFEST = "cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6"
HISTORICAL_TEST = "scripts/portraits/v2/tests/test_lab_equipment.py"

def runtime_resources(manifest):
    resources = manifest["resources"]
    if digest(canonical(manifest)) == HISTORICAL_MANIFEST:
        return {name: sha for name, sha in resources.items() if name != HISTORICAL_TEST}
    return resources

def local_bytes(root, name):
    root = Path(root).resolve()
    p = Path(name)
    if p.is_absolute() or ".." in p.parts or p.as_posix() != name:
        raise ValueError("UNSAFE_RESOURCE_PATH")
    target = root
    for part in p.parts:
        target = target / part
        if target.is_symlink():
            raise ValueError("UNSAFE_RESOURCE_PATH")
    return target.read_bytes()

def build(root):
    root = Path(root).resolve()
    paths = subprocess.check_output(["git", "-C", str(root), "ls-tree", "-r", "-z", BASE,
        "--", "assets/portraits", "scripts/portraits/v2", "docs/portraits", "data/references/races.json" ]).decode("utf-8").split("\0")
    resources = {}
    for entry in filter(None, paths):
        metadata, name = entry.split("\t", 1)
        mode, kind, expected = metadata.split()
        if kind != "blob" or mode not in ("100644", "100755"):
            raise ValueError("UNSUPPORTED_RESOURCE: " + name)
        data = local_bytes(root, name)
        actual = hashlib.sha1(("blob %d" % len(data)).encode() + b"\0" + data).hexdigest()
        if actual != expected:
            raise ValueError("SOURCE_CHANGED: " + name)
        resources[name] = digest(data)
    manifest = {"assetCommit": BASE, "resources": resources}
    revision = BASE
    rows = []
    for native in catalog(root)["species"]:
        species = native["speciesId"]
        slots = {}
        for slot in native["slots"]:
            slots[slot["key"]] = {"optional": slot["optional"], "options": [
                {"id": o["ref"], "revision": revision, "nativeId": o["nativeId"],
                 "artisticStatus": o["artisticStatus"]}
                for o in slot["options"] if o["ref"] is not None]}
        if species == "human":
            base = "assets/portraits/species/human/male/base/human-male-base-original.png"
            template_id = base
        else:
            source = json.loads(local_bytes(root, "scripts/portraits/v2/catalogues/" + species + "-male-face-v1.json"))
            if species == "orc":
                template_id = source["templates"][0]["templateId"]
                base = source["templates"][0]["source"]["path"]
            else:
                base = source["base"]["path"]
                template_id = base
        rows.append({"speciesId": species, "gender": native["gender"], "status": "candidate",
            "template": {"id": template_id, "revision": revision, "sha256": resources[base]},
            "slots": slots, "palettes": {k: [{"id": p["id"], "revision": revision} for p in v]
                for k,v in native["palettes"].items()}})
    for species in ("human", "orc", "elf", "dwarf"):
        rows.append({"speciesId": species, "gender": "female", "status": "unavailable"})
    return {"catalogueId": "bb-portrait-contract", "catalogueVersion": "1", "assetCommit": BASE,
            "resourceManifestSha256": digest(canonical(manifest)), "species": rows}, manifest

def main():
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    catalogue, manifest = build(Path.cwd())
    args.output.mkdir(parents=True, exist_ok=False)
    for name, value in (("catalogue", catalogue), ("manifest", manifest)):
        data = canonical(value)
        (args.output / (name + "-" + digest(data) + ".json")).write_bytes(data)

if __name__ == "__main__":
    main()
