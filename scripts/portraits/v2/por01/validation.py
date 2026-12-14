"""Read-only portrait contract checks; no rendering or resource substitution."""
import json
from pathlib import Path
from jsonschema import Draft202012Validator

_SCHEMA = Path(__file__).with_name("portrait-config-v1.schema.json")

def validate_structure(config):
    schema = json.loads(_SCHEMA.read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    return [{"code": "INVALID_STRUCTURE", "path": list(e.absolute_path),
             "message": e.message}
            for e in Draft202012Validator(schema).iter_errors(config)]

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
