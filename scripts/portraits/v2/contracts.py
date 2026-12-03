"""Versioned JSON contracts."""
import json
from pathlib import Path
from jsonschema import Draft202012Validator

class ContractError(ValueError):
    pass

NAMES = frozenset(("registry", "template", "component", "production-manifest", "compatibility", "audit"))

def validate(name, data):
    if name not in NAMES:
        raise ContractError(f"Unknown contract: {name}")
    schema = json.loads((Path(__file__).parent / "schemas" / (name + ".schema.json")).read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    errors = sorted(Draft202012Validator(schema).iter_errors(data), key=lambda e: str(e.path))
    if errors:
        raise ContractError(errors[0].message)
    return data

def read_json(path):
    def pairs(items):
        result = {}
        for key, value in items:
            if key in result:
                raise ContractError(f"Duplicate JSON key: {key}")
            result[key] = value
        return result
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"), object_pairs_hook=pairs)
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        raise ContractError(str(exc)) from exc
