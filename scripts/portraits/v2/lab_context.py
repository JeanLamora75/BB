"""Read-only, byte-bound preparation of exploratory contextual resources."""
import json
from PIL import Image, ImageChops
from .lab_catalog import git_blob_digest
from .lab_chromatic import tint
from .facial_hair_derivation import derive
from .compositor import compose
from .lab_cache import session_cached, open_image

@session_cached
def inventory(root):
    return json.loads((root / "scripts/portraits/v2/lab_context_inventory.json").read_text(encoding="utf-8"))

def load_pair(root, ref):
    images = []
    for field, mode in (("layer", "RGBA"), ("mask", "L")):
        path = root / ref[field]
        if git_blob_digest(path) != ref[field + "Blob"]:
            raise ValueError("Contextual resource identity mismatch: " + ref[field])
        with open_image(path) as image:
            if image.format != "PNG" or image.mode != mode or image.size != (512,512):
                raise ValueError("Invalid contextual PNG: " + ref[field])
            images.append(image.copy())
    return images

def protected_mouth_candidate(mouth):
    """Conservative exploratory protection, NOT an independent semantic opening mask."""
    if mouth.mode != "RGBA" or mouth.size != (512,512):
        raise ValueError("Invalid mouth")
    return mouth.getchannel("A").point([0]+[255]*255)

def safe_pilosity(base, mouth, nose_mask, layers):
    """Protect the entire visible mouth and declared nose; never alter donor RGB."""
    protection = protected_mouth_candidate(mouth)
    protected = ImageChops.lighter(protection, nose_mask.point([0]+[255]*255))
    result = base.copy()
    for layer in layers:
        adapted = derive(layer, protection, nose_mask, Image.new("L", (512,512)))
        _, result = compose(result, [adapted], adapted.getchannel("A"), "standard-overlay")
    for channel in ImageChops.difference(base,result).split():
        if ImageChops.multiply(channel, protected).getbbox():
            raise ValueError("Protected mouth or nose changed")
    return result

def colored_pilosity(layer, mask, rgb):
    return tint(layer, mask, rgb)

def pilosity_layers(root, model, mouth_path, rgb=None):
    spec = inventory(root)["pilosity"][model]
    if "common" in spec:
        refs = spec["common"]
    else:
        key = mouth_path.relative_to(root).as_posix()
        # Explicit exploratory donor policy, not a claim of mouth-specific approval.
        donor = key if key in spec["faces"] else next(k for k in spec["faces"] if k.endswith("/B01-layer.png"))
        refs = spec["faces"][donor]
    out = []
    for ref in refs:
        layer, mask = load_pair(root, ref)
        out.append(colored_pilosity(layer, mask, rgb) if rgb is not None else layer)
    return out

@session_cached
def scar_options(root):
    # Explicit variant selection; F01-F04 do not imply a known face binding.
    return {ref["layer"].split("/")[-2] + "/" + ref["layer"].split("/")[-1].removesuffix("-layer.png"): ref
            for refs in inventory(root)["scars"].values() for ref in refs}

def apply_scar(root, base, key):
    layer, mask = load_pair(root, scar_options(root)[key])
    return compose(base, [layer], mask, "skin-overlay")[1]

def render_pilosity(root, base, model, mouth_path, mouth, nose_mask, rgb=None):
    """Use a visible, byte-bound alternate donor only for the documented blocked pair.
    No protection is weakened and no original resource is edited.
    """
    layers = pilosity_layers(root, model, mouth_path, rgb)
    try:
        return safe_pilosity(base, mouth, nose_mask, layers)
    except ValueError as exc:
        if str(exc) != "Derived slot entirely invisible" or model != "P06-v2" or mouth_path.name != "B04-layer.png":
            raise
    spec = inventory(root)["pilosity"][model]["faces"]
    for donor in sorted(spec):
        if donor.endswith("/B01-layer.png"):
            continue
        alternate = []
        for ref in spec[donor]:
            layer, mask = load_pair(root, ref)
            alternate.append(colored_pilosity(layer, mask, rgb) if rgb is not None else layer)
        try:
            return safe_pilosity(base, mouth, nose_mask, alternate)
        except ValueError as exc:
            if str(exc) != "Derived slot entirely invisible":
                raise
    raise ValueError("P06-v2/B04: no visible protected donor; artistic adaptation required")

@session_cached
def approved_context(root):
    """Recognize only the exact owner-approved model definitions and resource bytes."""
    path = root / "docs/portraits/pilosity-scars/20261204/inventory.json"
    result = {"pilosity": [], "scars": []}
    try:
        record = json.loads(path.read_text(encoding="utf-8"))
        if record.get("decision") != "validated_by_user" or record.get("skin") != "original":
            return result
        approved = record["approvedResources"]
        active = inventory(root)
    except (OSError, ValueError, KeyError, TypeError):
        return result
    def valid(refs):
        try:
            return all(git_blob_digest(root / ref[field]) == ref[field+"Blob"]
                       for ref in refs for field in ("layer","mask"))
        except (OSError, KeyError, TypeError):
            return False
    for model, spec in active["pilosity"].items():
        if approved["pilosity"].get(model) != spec:
            continue
        groups = [spec["common"]] if "common" in spec else spec["faces"].values()
        if all(valid(group) for group in groups):
            result["pilosity"].append(model)
    options = scar_options(root)
    for model, refs in active["scars"].items():
        old = approved["scars"].get(model, [])
        for key, ref in options.items():
            if ref in refs and ref in old and valid([ref]):
                result["scars"].append(key)
    return result
