"""Local JSON boundary for the Node player write service."""
import json
import sys
from pathlib import Path
from .validation import validate_player, validate_transition, synchronize_palette_defaults, validate_structure
from .graphics import validate_graphics
from .bundle import digest
from .engine_revision import validate_engine

def main():
    request = json.load(sys.stdin)
    root = Path.cwd()
    current = request["current"]
    previous = request.get("previous")
    paths = set(request["permanentPaths"])
    config = current.get("portrait_config")
    errors = validate_player(current, permanent_paths=paths)
    if not errors and config is not None:
        p = config["provenance"]
        archive = root / "docs/architecture/por01/bundle"
        try:
            def read(kind, sha):
                data = (archive / (kind + "-" + sha + ".json")).read_bytes()
                if digest(data) != sha:
                    raise ValueError("archive digest mismatch")
                return json.loads(data)
            catalogue = read("catalogue", p["catalogueSha256"])
            manifest = read("manifest", p["resourceManifestSha256"])
            identity = config["identity"]
            exact = any("compatibility" in row and (row["speciesId"], row["gender"]) ==
                        (identity["speciesId"], identity["gender"]) for row in catalogue["species"])
            # In exact selections, an absent palette is evidence-bound, not a default to fill.
            if request.get("normalize") and not exact:
                config = synchronize_palette_defaults(config)
                current["portrait_config"] = config
            errors = validate_graphics(config, catalogue, manifest, root)
            errors.extend(validate_engine(p, manifest))
        except (OSError, ValueError, KeyError):
            errors = [{"code": "HISTORICAL_REFERENCE_UNAVAILABLE"}]
    if not errors and previous is not None:
        if config is not None and previous.get("portrait_config") is not None and validate_structure(previous["portrait_config"]):
            errors = [{"code": "EXPLICIT_MIGRATION_REQUIRED"}]
        else:
            errors = validate_transition(previous, current, permanent_paths=paths)
    print(json.dumps({"errors": errors, "config": config}))

if __name__ == "__main__":
    main()
