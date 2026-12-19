"""Supplemental business references pinned to the architectural commit."""
import hashlib
import json
from ..por01.bundle import local_bytes, digest
from ..lab_equipment import LEGACY_TO_POSITION

ASSET_COMMIT = "86860ffb82f7638aaeba1424a31b153bf7373a92"
BLOBS = {
    "data/references/positions.json": "f0f28b4056c2310f998790e7790279ed874b53e3",
    "locales/fr/positions.json": "6060f380eecd0d17cf9610c1d7a4c581fabfbdae",
    "locales/en/positions.json": "89c4427683c89dbc053fbf5e28e31da85205cd56"
}

APPROVAL = "docs/portraits/equipment-production-approval.json"


def verify_equipment_refs(root, manifest, species, *, approval=None):
    if manifest["assetCommit"] != ASSET_COMMIT:
        raise ValueError("EQUIPMENT_REVISION_UNAVAILABLE")
    refs = BLOBS if approval is None else approval["positionReferences"]
    if set(refs) != set(BLOBS):
        raise ValueError("EQUIPMENT_REFERENCE_INVALID")
    for path, expected in refs.items():
        data = local_bytes(root, path)
        def git_blob_sha(raw):
            return hashlib.sha1(("blob %d" % len(raw)).encode()+b"\0"+raw).hexdigest()
        actual = git_blob_sha(data)
        # Existing Windows checkouts may have CRLF for these three JSON files.
        # Only the approved LF-equivalent bytes are accepted; all other changes fail.
        if approval is not None and actual != expected:
            actual = git_blob_sha(data.replace(b"\r\n", b"\n"))
        if actual != expected:
            raise ValueError("EQUIPMENT_REFERENCE_DIGEST_MISMATCH:"+path)
    name = f"scripts/portraits/v2/catalogues/{species}-male-equipment-staging.json"
    if name not in manifest["resources"]:
        raise ValueError("EQUIPMENT_CATALOGUE_UNAVAILABLE")
    data = local_bytes(root,name)
    catalogue = json.loads(data)
    if digest(data) != manifest["resources"][name]:
        raise ValueError("EQUIPMENT_CATALOGUE_DIGEST_MISMATCH")
    for component in catalogue["components"]:
        for ref in (component,*component["colorRoles"].values()):
            if manifest["resources"].get(ref["path"]) != ref["sha256"]:
                raise ValueError("EQUIPMENT_RESOURCE_NOT_FROZEN:"+ref["path"])
    if approval is not None:
        approved = approval["catalogues"].get(species, {})
        if (approved.get("status") != "validated"
                or approved.get("sha256") != manifest["resources"][name]
                or set(approved.get("components", [])) != {"armor", "helmet"}):
            raise ValueError("EQUIPMENT_NOT_HOMOLOGATED")
    return dict(refs)


def resolve_equipment_context(root, manifest, species, context, mode):
    if not context.get("position"):
        return context, {}
    if mode != "production":
        return context, verify_equipment_refs(root, manifest, species)
    data = local_bytes(root, APPROVAL)
    approval = json.loads(data)
    if (approval.get("schemaVersion") != 1 or approval.get("status") != "validated"
            or approval.get("decision") != "validated_by_user"
            or approval.get("assetCommit") != manifest.get("assetCommit")):
        raise ValueError("EQUIPMENT_NOT_HOMOLOGATED")
    refs = verify_equipment_refs(root, manifest, species, approval=approval)
    mapping = approval["positionMapping"]
    reference_ids = {row["id"] for row in json.loads(local_bytes(root, "data/references/positions.json"))["positions"]}
    if set(mapping) != reference_ids or set(mapping.values()) != {"lineman", "thrower", "catcher", "blocker", "blitzer"}:
        raise ValueError("EQUIPMENT_POSITION_MAPPING_INVALID")
    position = context["position"].lower().replace("_", "-")
    position = LEGACY_TO_POSITION.get(position, position)
    if position not in mapping:
        raise ValueError("EQUIPMENT_POSITION_NOT_APPROVED")
    return {**context, "position": mapping[position]}, {**refs, "approvalSha256": digest(data)}
