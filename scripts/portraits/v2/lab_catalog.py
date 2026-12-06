"""Versioned exploratory catalogue; approval is evidence-bound, not inferred from names."""
import hashlib
import json
import re
from pathlib import Path
from .lab_cache import cached, file_bytes, session_cached, sha256

PATTERNS = {"eyes": "E", "eyebrows": "S", "noses": "N", "mouths": "B", "hair": "C", "tattoo": "T"}

def identity(key):
    match = re.fullmatch(r"([A-Z]+[0-9]+)(?:-v([0-9]+)(?:-reconstruction)?)?", key)
    if not match:
        raise ValueError(f"Identifiant invalide : {key}")
    return match[1], int(match[2] or 1)

def digest(path):
    return sha256(file_bytes(path))

@session_cached
def discover(assets):
    result = {}
    for slot, prefix in PATTERNS.items():
        folder = assets / ("parts/markings/tattoos/candidates" if slot == "tattoo" else "parts/" + slot)
        entries = {}
        for path in sorted(folder.rglob("*-layer.png")):
            key = path.parent.name if slot == "tattoo" else path.stem.removesuffix("-layer")
            if not re.fullmatch(prefix + r"[0-9]+(?:-v[0-9]+(?:-reconstruction)?)?", key):
                continue
            if slot == "tattoo" and path.stem != identity(key)[0] + "-layer":
                continue
            if slot != "tattoo" and path.parent != folder and "candidates" not in path.relative_to(folder).parts:
                continue
            if key in entries:
                raise ValueError(f"Version ambigue : {slot}/{key}")
            entries[key] = path
        if slot in ("tattoo", "hair"):
            entries = {"": None, **entries}
        if not entries:
            raise ValueError(f"Catalogue vide : {slot}")
        result[slot] = entries
    return result

def git_blob_digest(path):
    data = file_bytes(path)
    return cached("git-digests", data, lambda: hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest(), 512)

def approvals(root, entries):
    key = (root, tuple((slot, tuple(options.items())) for slot, options in entries.items()))
    return cached("approvals", key, lambda: _approvals(root, entries), 8)

def _approvals(root, entries):
    """Read documented inventories; require exact layer and SHA-256 or Git blob identity."""
    approved = set()
    index = {p.relative_to(root).as_posix(): (slot, key, p)
             for slot, options in entries.items() for key, p in options.items() if p is not None}
    for path in sorted((root / "docs/portraits").glob("*/*/inventory.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        records = []
        if data.get("validation", {}).get("artistic") == "validated_by_user":
            layer = data.get("files", {}).get("layer")
            sums = path.with_name("SHA256SUMS")
            hashes = {}
            if sums.is_file():
                for line in sums.read_text(encoding="utf-8").splitlines():
                    fields = line.split(maxsplit=1)
                    if len(fields) == 2:
                        hashes[fields[1].strip()] = fields[0]
            records.append((layer, hashes.get(layer)))
        for item in data.get("items", []):
            if item.get("artistic") == "validated_by_user":
                records.append((item.get("layer"), item.get("sha256_layer")))
                if data.get("type") == "owner_confirmed_artistic_inventory":
                    layer, expected = item.get("layer"), item.get("git_blob_sha")
                    if layer in index and isinstance(expected, str) and re.fullmatch(r"[0-9a-f]{40}", expected):
                        slot, key, asset = index[layer]
                        if item.get("slot") == slot and item.get("id") == key and git_blob_digest(asset) == expected:
                            approved.add((slot, key))
        for layer, expected in records:
            if layer in index and expected:
                slot, key, asset = index[layer]
                if digest(asset) == expected:
                    approved.add((slot, key))
    return approved

def preferred(entries, approved, validated_only=False):
    """One version per family: latest evidenced approval, else existing baseline."""
    result = {}
    for slot, options in entries.items():
        groups = {}
        for key, path in options.items():
            if key:
                groups.setdefault(identity(key)[0], []).append(key)
        selected = {"": None} if "" in options else {}
        for family, keys in sorted(groups.items()):
            verified = [k for k in keys if (slot, k) in approved]
            baseline = [k for k in keys if (slot == "tattoo" or "candidates" not in options[k].parts)]
            pool = verified or ([] if validated_only else baseline)
            if pool:
                key = max(pool, key=lambda k: (identity(k)[1], k))
                selected[key] = options[key]
        result[slot] = selected
    return result
