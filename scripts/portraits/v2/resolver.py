"""Resolve immutable repository resources from an exact Git commit."""
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import platform
import re
import subprocess
from PIL import Image, __version__ as pillow_version
from .contracts import validate, ContractError
from .registry import load_registry_data
from .anatomy import gate
from .lab_cache import LOCAL, local_root, local_blob, session_cached

class ResolutionError(ValueError):
    pass

def _git(root, *args):
    if local_root(root) and args == ("rev-parse", "HEAD"):
        return LOCAL.encode()
    try:
        return subprocess.check_output(["git", "-C", str(root), *args], stderr=subprocess.PIPE)
    except (OSError, subprocess.CalledProcessError) as exc:
        raise ResolutionError(f"Git resource unavailable: {args}") from exc

def _blob(root, commit, path):
    parts = PurePosixPath(path)
    if not path or parts.is_absolute() or ".." in path.split("/") or "\\" in path or ":" in path or any(p in ("", ".") for p in path.split("/")):
        raise ResolutionError(f"Unsafe resource path: {path}")
    if commit == LOCAL:
        return local_blob(root, path)
    entry = _git(root, "ls-tree", commit, "--", path).decode().splitlines()
    if len(entry) != 1 or not entry[0].startswith(("100644 blob ", "100755 blob ")):
        raise ResolutionError(f"Missing or nonregular resource: {path}")
    return _git(root, "show", f"{commit}:{path}")

def _resource(root, commit, resource, mode, size):
    path = resource["path"]
    data = _blob(root, commit, path)
    if hashlib.sha256(data).hexdigest() != resource["sha256"]:
        raise ResolutionError(f"SHA-256 mismatch: {path}")
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.format != "PNG" or image.mode != mode or image.size != size:
                raise ResolutionError(f"Invalid PNG mode or dimensions: {path}")
            image.load()
    except (OSError, ValueError) as exc:
        raise ResolutionError(f"Invalid PNG: {path}") from exc
    return dict(resource)

@session_cached
def _json_blob(root, commit, path):
    def pairs(items):
        result = {}
        for key, value in items:
            if key in result:
                raise ResolutionError(f"Duplicate JSON key: {key}")
            result[key] = value
        return result
    return json.loads(_blob(root, commit, path), object_pairs_hook=pairs)

def _select(items, key, identifier, revision=None):
    matches = [item for item in items if item.get(key) == identifier and
               (revision is None or item.get("revision") == revision)]
    if len(matches) != 1:
        raise ResolutionError(f"Missing or ambiguous reference: {identifier}")
    return matches[0]

def resolve(root, commit, manifest, catalogue_path):
    try:
        validate("production-manifest", manifest)
        if not re.fullmatch(r"[a-f0-9]{40}", commit) or _git(root, "rev-parse", commit + "^{commit}").decode().strip() != commit:
            raise ResolutionError("Exact commit required")
        if not isinstance(catalogue_path, str):
            raise ResolutionError("Catalogue must be a committed JSON path")
        catalogue = _json_blob(root, commit, catalogue_path)
        template = validate("template", _select(catalogue.get("templates", []), "templateId", manifest["templateId"], manifest.get("templateRevision")))
        component = validate("component", _select(catalogue.get("components", []), "componentId", manifest["componentId"], manifest["componentRevision"]))
        category = load_registry_data(validate("registry", _json_blob(root, commit, "scripts/portraits/v2/registry.json"))).get(component["categoryId"])
        if component["compositionStrategy"] != category.composition_strategy:
            raise ResolutionError("Strategy incompatible with registry")
        source = template["source"]
        reference = dict(templateId=template["templateId"], revision=template["revision"], sha256=source["sha256"])
        if reference not in component["compatibleTemplates"]:
            raise ResolutionError("Template incompatible")
        profile = validate("compatibility", _select(catalogue.get("compatibility", []), "profileId", manifest["compatibilityProfileId"]))
        if reference not in profile["templates"] or component["categoryId"] not in profile["categories"]:
            raise ResolutionError("Compatibility profile mismatch")
        if manifest["mode"] == "homologation" or profile["requiresApprovedResources"]:
            if template["status"] != "approved" or component["status"] != "approved":
                raise ResolutionError("Approved resources required")
        _resource(root, commit, source, "RGBA", (source["nativeWidth"], source["nativeHeight"]))
        for layer in component["layers"]:
            if layer["slot"] not in category.allowed_slots:
                raise ResolutionError("Invalid layer slot")
            _resource(root, commit, layer, "RGBA", (512, 512))
        if component["validationProfile"] != category.validation_profile:
            raise ResolutionError("Validation profile mismatch")
        if not set(category.required_anchors).issubset(component.get("anchors", [])):
            raise ResolutionError("Required anchors missing")
        if not set(category.required_masks).issubset(m["maskId"] for m in component["masks"]):
            raise ResolutionError("Required masks missing")
        if not set(component["colorRoles"]).issubset(category.color_roles):
            raise ResolutionError("Unknown color role")
        for mask in component["masks"]:
            _resource(root, commit, mask, "L", (512, 512))
        profiles = {}
        for name, identifier in (("anchor", template["anchorProfileId"]), ("mask", template["maskProfileId"]), ("palette", template["paletteProfileId"]), ("scenario", manifest["scenarioProfileId"])):
            profiles[name] = _select(catalogue.get(name, []), "profileId", identifier)
        geometry = {'geometryStatus':'NOT_RUN','artisticStatus':'PENDING_HUMAN'}
        if (category.family_id == 'fantasy-anatomy' or template['speciesId'] != 'human' or
                category.required_anchors or component.get('anchors') or
                category.composition_strategy == 'anchored-overlay' or 'coordinateSpace' in profiles['anchor']):
            geometry = gate(template, profiles['anchor'], component, category)
        return dict(manifest, geometry=geometry, sourceCommit=commit, cataloguePath=catalogue_path, template=template, component=component,
                    compatibility=profile, profiles=profiles, pythonVersion=platform.python_version(),
                    pillowVersion=pillow_version, pipelineVersion="2.0.0")
    except (ContractError, KeyError, TypeError, ValueError) as exc:
        if isinstance(exc, ResolutionError):
            raise
        raise ResolutionError(str(exc)) from exc

def write_resolved(result, output):
    with Path(output).open("x", encoding="utf-8") as handle:
        json.dump(result, handle, sort_keys=True, indent=2, allow_nan=False)
        handle.write("\n")
