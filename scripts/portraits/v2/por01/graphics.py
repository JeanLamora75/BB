"""Validate frozen catalogue references and resource integrity without network access."""
from .bundle import canonical, digest, local_bytes, runtime_resources
from .compatibility import approved

class PreparedGraphics:
    """Private snapshot for repeated checks; never trusts caller-supplied digests."""
    def __init__(self, catalogue, manifest, root):
        from copy import deepcopy
        self._catalogue = deepcopy(catalogue)
        self._manifest = deepcopy(manifest)
        self._root = root
        self._digests = (digest(canonical(self._catalogue)), digest(canonical(self._manifest)))

    def validate(self, config, *, production=True, verify_resources=True):
        return _validate_graphics(config, self._catalogue, self._manifest, self._root,
                                  production=production, verify_resources=verify_resources,
                                  digests=self._digests)

def validate_graphics(config, catalogue, manifest, root, *, production=True, verify_resources=True):
    return _validate_graphics(config, catalogue, manifest, root, production=production,
                              verify_resources=verify_resources,
                              digests=(digest(canonical(catalogue)), digest(canonical(manifest))))

def _validate_graphics(config, catalogue, manifest, root, *, production, verify_resources, digests):
    from .validation import validate_structure
    errors = validate_structure(config)
    if errors:
        return errors
    def error(code, **details):
        errors.append(dict(code=code, **details))
    p = config["provenance"]
    for field, expected in {
        "catalogueId": catalogue["catalogueId"],
        "catalogueVersion": catalogue["catalogueVersion"],
        "catalogueSha256": digests[0],
        "resourceManifestSha256": digests[1],
        "assetCommit": manifest["assetCommit"],
    }.items():
        if p[field] != expected:
            error("HISTORICAL_REFERENCE_UNAVAILABLE", field=field)
    if catalogue["resourceManifestSha256"] != digests[1] or catalogue["assetCommit"] != manifest["assetCommit"]:
        error("MANIFEST_MISMATCH")
    i = config["identity"]
    rows = [r for r in catalogue["species"] if (r["speciesId"], r["gender"]) == (i["speciesId"], i["gender"])]
    if len(rows) != 1 or rows[0]["status"] == "unavailable":
        error("CATALOGUE_UNAVAILABLE")
        return errors
    row = rows[0]
    if production and row["status"] != "homologated":
        error("NOT_HOMOLOGATED")
    if config["template"] != row["template"]:
        error("TEMPLATE_MISMATCH")
    slots = row["slots"]
    components = config["components"]
    marks = config["markings"]
    for key in components:
        if key not in slots or key in ("scar", "tattoo"):
            error("SLOT_NOT_APPLICABLE", slot=key)
    def check_ref(key, value, options):
        if not any(all(value[k] == o[k] for k in ("id", "revision")) for o in options):
            error("UNKNOWN_REFERENCE", slot=key)
    for key, slot in slots.items():
        if key in ("scar", "tattoo"):
            for value in marks["scars" if key == "scar" else "tattoos"]:
                check_ref(key, value, slot["options"])
        elif key not in components:
            error("OPTIONAL_SLOT_NOT_EXPLICIT" if slot["optional"] else "REQUIRED_COMPONENT", slot=key)
        elif components[key] is None:
            if not slot["optional"]:
                error("REQUIRED_COMPONENT", slot=key)
        else:
            check_ref(key, components[key], slot["options"])
    for key, field in (("scar", "scars"), ("tattoo", "tattoos")):
        if key not in slots and marks[field]:
            error("SLOT_NOT_APPLICABLE", slot=key)
    roles = {"skin": ("skins", None), "iris_color": ("iris", "eyes"),
             "hair_color": ("hair", "hair"), "brow_color": ("hair", "eyebrows"),
             "beard_color": ("hair", "facial-hair" if "facial-hair" in slots else "pilosity")}
    for role, value in config["palettes"].items():
        if role not in roles:
            error("PALETTE_NOT_APPLICABLE", role=role)
            continue
        family, slot = roles[role]
        options = row["palettes"][family]
        if not options or (slot is not None and components.get(slot) is None):
            error("PALETTE_NOT_APPLICABLE", role=role)
        else:
            check_ref(role, value, options)
    if "compatibility" in row:
        if not errors and not approved(config, row):
            error("UNPROVEN_GRAPHIC_COMBINATION")
        if production and config["generation"]["mode"] != "production":
            error("PRODUCTION_MODE_REQUIRED")
    if verify_resources:
        for name, expected in runtime_resources(manifest).items():
            try:
                if digest(local_bytes(root, name)) != expected:
                    error("RESOURCE_DIGEST_MISMATCH", resource=name)
            except (OSError, ValueError):
                error("HISTORICAL_RESOURCE_UNAVAILABLE", resource=name)
    return errors
