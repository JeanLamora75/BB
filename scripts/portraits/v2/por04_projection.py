"""Read-only projection of validated POR01/POR03 requests."""
from .por04_hashes import identity_hash, composition_hash
from .por03.composer import native_selection, reject
from .por03.equipment_refs import verify_equipment_refs
from PIL import __version__ as pillow_version
import zlib
import platform
from . import lab_equipment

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
    equipment = {}
    if context.get("position"):
        equipment = verify_equipment_refs(composer.root, composer.manifest, row["speciesId"])
        if mode == "production":
            reject("EQUIPMENT_NOT_HOMOLOGATED")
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
        effective = {"position": lab_equipment.LEGACY_TO_POSITION.get(selected["position"], selected["position"]),
                     "helmet_visible": selected["helmet_visible"],
                     "team_primary": selected["team_primary"].lower(),
                     "team_secondary": selected["team_secondary"].lower()}
    c = composition_hash(i, effective, resources)
    return {"identityHash": i, "compositionHash": c, "identity": intrinsic,
            "context": effective, "resources": resources}
