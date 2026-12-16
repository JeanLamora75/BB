"""Read-only portrait contract checks; no rendering or resource substitution."""
import json
from pathlib import Path
from functools import lru_cache
from jsonschema import Draft202012Validator

_SCHEMA = Path(__file__).with_name("portrait-config-v1.schema.json")

@lru_cache(maxsize=1)
def _compiled_schema():
    schema = json.loads(_SCHEMA.read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    return Draft202012Validator(schema)

def validate_structure(config):
    return [{"code": "INVALID_STRUCTURE", "path": list(e.absolute_path),
             "message": e.message}
            for e in _compiled_schema().iter_errors(config)]

def validate_player(player, *, permanent_paths):
    config, path = player.get("portrait_config"), player.get("portrait_path")
    if config is not None and path is not None:
        return [{"code": "AMBIGUOUS_MODE"}]
    if path is not None:
        if not isinstance(path, str) or not path or path not in permanent_paths:
            return [{"code": "UNREGISTERED_PERMANENT_PORTRAIT"}]
        return []
    if config is None:
        return []
    errors = validate_structure(config)
    if errors:
        return errors
    identity = config["identity"]
    for field, column in (("speciesId", "race_id"), ("gender", "gender")):
        if identity[field] != player.get(column):
            errors.append({"code": "IDENTITY_MISMATCH", "field": column})
    return errors

def synchronize_palette_defaults(config):
    """Apply defaults to an explicitly selected hair-family palette, preserving overrides."""
    from copy import deepcopy
    result = deepcopy(config)
    palettes = result["palettes"]
    components = result["components"]
    roles = {"hair_color": "hair", "brow_color": "eyebrows",
             "beard_color": "facial-hair" if "facial-hair" in components else "pilosity"}
    selected = next((palettes[k] for k in roles if k in palettes and components.get(roles[k]) is not None), None)
    if selected is not None:
        for role, slot in roles.items():
            if components.get(slot) is not None and role not in palettes:
                palettes[role] = deepcopy(selected)
    return result

def validate_transition(previous, current, *, permanent_paths):
    errors = validate_player(current, permanent_paths=permanent_paths)
    if errors:
        return errors
    before, after = previous.get("portrait_config"), current.get("portrait_config")
    if before is None or after is None:
        return errors
    fields = ("template", "components", "palettes", "markings")
    changed = any(before.get(k) != after.get(k) for k in fields)
    old = before["identity"]["appearanceRevision"]
    new = after["identity"]["appearanceRevision"]
    if new != old + int(changed):
        errors.append({"code": "APPEARANCE_REVISION_MISMATCH"})
    return errors
