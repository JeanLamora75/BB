"""Supplemental business references pinned to the architectural commit."""
import hashlib
from ..por01.bundle import local_bytes

ASSET_COMMIT = "86860ffb82f7638aaeba1424a31b153bf7373a92"
BLOBS = {
    "data/references/positions.json": "f0f28b4056c2310f998790e7790279ed874b53e3",
    "locales/fr/positions.json": "6060f380eecd0d17cf9610c1d7a4c581fabfbdae",
    "locales/en/positions.json": "89c4427683c89dbc053fbf5e28e31da85205cd56"
}

def verify_equipment_refs(root, manifest, species):
    if manifest["assetCommit"] != ASSET_COMMIT:
        raise ValueError("EQUIPMENT_REVISION_UNAVAILABLE")
    for path, expected in BLOBS.items():
        data = local_bytes(root, path)
        actual = hashlib.sha1(("blob %d" % len(data)).encode()+b"\0"+data).hexdigest()
        if actual != expected:
            raise ValueError("EQUIPMENT_REFERENCE_DIGEST_MISMATCH:"+path)
    name = f"scripts/portraits/v2/catalogues/{species}-male-equipment-staging.json"
    if name not in manifest["resources"]:
        raise ValueError("EQUIPMENT_CATALOGUE_UNAVAILABLE")
    import json
    from ..por01.bundle import digest
    catalogue = json.loads(local_bytes(root,name))
    if digest(local_bytes(root,name)) != manifest["resources"][name]:
        raise ValueError("EQUIPMENT_CATALOGUE_DIGEST_MISMATCH")
    for component in catalogue["components"]:
        for ref in (component,*component["colorRoles"].values()):
            if manifest["resources"].get(ref["path"]) != ref["sha256"]:
                raise ValueError("EQUIPMENT_RESOURCE_NOT_FROZEN:"+ref["path"])
    return dict(BLOBS)
