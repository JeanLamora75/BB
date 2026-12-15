"""Read-only local administrative workshop, independent of player associations."""
import base64
import io
import json
import sys
from pathlib import Path
from PIL import Image
from .generator import Generator
from ..por01.validation import validate_player
from ..por03.composer import Composer, Rejected

def main():
    request = json.load(sys.stdin)
    root = Path.cwd()
    mode = request["mode"]
    if mode not in ("production", "qualification"):
        raise ValueError("INVALID_MODE")
    race, gender = request["race"], request["gender"]
    action = request["action"]
    if action in ("validate", "preview"):
        config = request["config"]
        errors = validate_player({"race_id": race, "gender": gender, "portrait_config": config}, permanent_paths=set())
        if errors:
            return {"ok": False, "code": errors[0]["code"]}
        composer = Composer(root)
        try:
            if action == "validate":
                composer.prepare(config, mode)
                return {"ok": True, "config": config}
            result = composer.compose({"config": config, "mode": mode, "context": {}})
            with Image.open(io.BytesIO(base64.b64decode(result["png"]))) as master:
                master.load()
                image = master.resize((256, 256), Image.Resampling.LANCZOS)
                output = io.BytesIO()
                image.save(output, format="PNG", optimize=False, compress_level=6)
            return {"ok": True, "png": base64.b64encode(output.getvalue()).decode("ascii"), "mode": mode}
        except Rejected as exc:
            code = exc.diagnostics[0]["code"]
            return {"ok": False, "code": code}
        except (OSError, ValueError, KeyError):
            return {"ok": False, "code": "HISTORICAL_REFERENCE_UNAVAILABLE"}
        except Exception:
            return {"ok": False, "code": "COMPOSITION_FAILED"}
    g = Generator(root)
    row = next((r for r in g.catalogue["species"] if (r["speciesId"], r["gender"]) == (race, gender)), None)
    if action == "catalogue":
        if row is None:
            row = {"speciesId": race, "gender": gender, "status": "unavailable"}
        return {"ok": True, "catalogue": row, "provenance": g.provenance, "experimental": mode == "qualification",
                "generationAllowed": row["status"] == "homologated" or (mode == "qualification" and row["status"] == "candidate")}
    if action != "generate":
        raise ValueError("INVALID_ACTION")
    result = g.generate(race, gender, mode=mode)
    if result["ok"]:
        return {"ok": True, "config": result["config"]}
    return {"ok": False, "code": result["diagnostics"][0]["code"]}

if __name__ == "__main__":
    print(json.dumps(main()))
