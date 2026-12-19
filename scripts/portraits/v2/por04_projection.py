"""Read-only projection of validated POR01/POR03 requests."""
from .por04_hashes import identity_hash, composition_hash
from .por03.composer import native_selection, reject
from .por03.equipment_refs import resolve_equipment_context
from PIL import __version__ as pillow_version
import zlib
import platform
import hashlib
from functools import lru_cache
from . import lab_equipment

@lru_cache(maxsize=256)
def equipment_effect(root, species, manifest_digest, position, helmet, primary, secondary):
    """Fingerprint exact native equipment-layer pixels, not colour labels.
    The immutable manifest is part of the memoization key. No full portrait
    is composed, and unequal layers are never merged by perceptual similarity.
    """
    data, components = lab_equipment.equipment_catalogue(root, species)
    mapping = lab_equipment.native_positions(data, lab_equipment.shared_positions(root))
    native = mapping[position]
    result = []
    for slot in ("armor", "helmet") if helmet == "1" else ("armor",):
        component = components[data["positions"][native][slot]]
        image = lab_equipment.component_layer(root, component, (primary, secondary), species)
        result.append((slot, component["id"], hashlib.sha256(image.tobytes()).hexdigest()))
    return tuple(result)

def project(composer, request):
    if request.get("portrait_path") is not None:
        reject("CUSTOM_PORTRAIT_PROTECTED")
    mode = request.get("mode", "production")
    if mode not in ("qualification", "production"):
        reject("INVALID_MODE")
    cfg = request.get("config")
    row = composer.prepare(cfg, mode)
    if row["gender"] != "male":
        reject("ADAPTER_UNAVAILABLE")
    context = request.get("context", {})
    allowed = {"position", "team_primary", "team_secondary", "helmet_visible"}
    if not isinstance(context, dict) or set(context) - allowed or any(not isinstance(v,str) for v in context.values()):
        reject("INVALID_CONTEXT")
    if not context.get("position") and any(context.get(k) for k in ("team_primary", "team_secondary")):
        reject("CONTEXT_POSITION_REQUIRED")
    try:
        context, equipment = resolve_equipment_context(composer.root, composer.manifest, row["speciesId"], context, mode)
    except (ValueError, OSError, KeyError, TypeError) as exc:
        code = "EQUIPMENT_NOT_HOMOLOGATED" if str(exc) == "EQUIPMENT_NOT_HOMOLOGATED" else "EQUIPMENT_REFERENCE_INVALID"
        reject(code, detail=str(exc))
    intrinsic = {k: cfg[k] for k in ("template", "components", "palettes", "markings")}
    intrinsic["identity"] = {k: cfg["identity"][k] for k in ("speciesId", "gender")}
    intrinsic["schemaVersion"] = cfg["schemaVersion"]
    i = identity_hash(intrinsic)
    resources = {"provenance": cfg["provenance"], "equipment": equipment,
                 "nativeSelection": native_selection(cfg, row),
                 "python": platform.python_version(), "pillow": pillow_version,
                 "zlib": zlib.ZLIB_RUNTIME_VERSION, "platform": platform.platform()}
    selected = lab_equipment.selection(composer.root, context, row["speciesId"])
    effective = {}
    if selected["position"]:
        position = lab_equipment.LEGACY_TO_POSITION.get(selected["position"], selected["position"])
        layers = equipment_effect(composer.root, row["speciesId"],
                                  cfg["provenance"]["resourceManifestSha256"],
                                  position, selected["helmet_visible"],
                                  selected["team_primary"].lower(),
                                  selected["team_secondary"].lower())
        effective = {"equipmentLayers": [list(layer) for layer in layers]}
    c = composition_hash(i, effective, resources)
    return {"identityHash": i, "compositionHash": c, "identity": intrinsic,
            "context": effective, "resources": resources}
