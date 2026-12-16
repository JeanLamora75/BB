"""Read-only local administrative workshop, independent of player associations."""
import base64
import io
import json
import sys
from pathlib import Path
from PIL import Image
from .generator import Generator, MAN
from ..por01.validation import validate_player
from ..por03.composer import Composer, Rejected

ACTIVE_HUMAN_MALE = "dfe7a985371c4da6968ab6fca3e80969c91af5bb538be81507be4644850c93ab"

ACTIVE_MALE = {"human": ACTIVE_HUMAN_MALE, **{"orc":"658ba2e1d96f5e74b43437434c8888b0fa8f08026156622df00bb3fef07a9007","elf":"3261f6e7773a92f5f3618f2572d388f38cd79da9a7ff56644086a55f23dad3e7","dwarf":"9e78e1c0cb2f45734fb2b6b4f2d1766ae9582ea97ec7f2fbc02e1110c380f866"}}

def generator_for_identity(root, race, gender, mode):
    # Qualification retains the historical archive; production routes exact identities.
    if mode == "production" and gender == "male" and race in ACTIVE_MALE:
        return Generator(root, ACTIVE_MALE[race], MAN)
    return Generator(root)

def handle(request, session=None):
    root = Path.cwd()
    mode = request["mode"]
    if mode not in ("production", "qualification"):
        raise ValueError("INVALID_MODE")
    race, gender = request["race"], request["gender"]
    action = request["action"]
    if action in ("validate", "preview", "verify-composition"):
        if action == "verify-composition" and mode != "production":
            return {"ok": False, "code": "PRODUCTION_MODE_REQUIRED"}
        config = request["config"]
        errors = validate_player({"race_id": race, "gender": gender, "portrait_config": config}, permanent_paths=set())
        if errors:
            return {"ok": False, "code": errors[0]["code"]}
        composer = Composer(root) if session is None else session["composer"]
        try:
            if action == "validate":
                composer.prepare(config, mode)
                return {"ok": True, "config": config}
            result = composer.compose({"config": config, "mode": mode, "context": {}})
            if action == "verify-composition":
                # Composer has decoded the full PNG and verified exact pixels, RGBA and nonempty alpha.
                metrics = result["metrics"]
                response = {"ok": True, "verification": {"width": 512, "height": 512, "mode": "RGBA",
                        "pngSha256": metrics["pngSha256"], "pixelSha256": metrics["pixelSha256"],
                        "alphaStatus": metrics["alphaStatus"], "provenance": result["provenance"]}}
                if session is not None:
                    response["timing"] = {k: metrics[k] for k in ("cold", "preparationMs", "compositionMs", "encodingMs", "cacheHits", "cacheMisses")}
                return response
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
    if session is None:
        g = generator_for_identity(root, race, gender, mode)
    else:
        key = (race, gender, mode)
        if key not in session["generators"]:
            if len(session["generators"]) >= 2:
                raise ValueError("BATCH_IDENTITY_LIMIT")
            session["generators"][key] = generator_for_identity(root, race, gender, mode)
        g = session["generators"][key]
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

def main():
    return handle(json.load(sys.stdin))

def serve_batch():
    # One private session per R2 draft; no data or trusted state across batches.
    session = {"composer": Composer(Path.cwd()), "generators": {}}
    for line in sys.stdin:
        if len(line.encode("utf-8")) > 262144:
            raise ValueError("BATCH_REQUEST_TOO_LARGE")
        request = json.loads(line)
        if request.get("mode") != "production" or request.get("action") not in ("generate", "verify-composition"):
            raise ValueError("INVALID_BATCH_ACTION")
        result = handle(request, session)
        print(json.dumps(result), flush=True)

if __name__ == "__main__":
    if sys.argv[1:] == ["--batch"]:
        serve_batch()
    else:
        print(json.dumps(main()))
