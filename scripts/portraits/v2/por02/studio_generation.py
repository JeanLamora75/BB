"""Read-only local administrative workshop, independent of player associations."""
import base64
import io
import json
import sys
import time
from pathlib import Path
from PIL import Image
from .generator import Generator, MAN, CAT
from ..por01.bundle import local_bytes, digest, runtime_resources
from ..por01.engine_revision import engine_identity
from ..por01.validation import validate_player
from ..por03.composer import Composer, Rejected

ACTIVE_HUMAN_MALE = "dfe7a985371c4da6968ab6fca3e80969c91af5bb538be81507be4644850c93ab"

ACTIVE_MALE = {"human": ACTIVE_HUMAN_MALE, **{"orc":"658ba2e1d96f5e74b43437434c8888b0fa8f08026156622df00bb3fef07a9007","elf":"3261f6e7773a92f5f3618f2572d388f38cd79da9a7ff56644086a55f23dad3e7","dwarf":"9e78e1c0cb2f45734fb2b6b4f2d1766ae9582ea97ec7f2fbc02e1110c380f866"}}

def generator_for_identity(root, race, gender, mode, verified_manifest=None):
    # Qualification retains the historical archive; production routes exact identities.
    options = {} if verified_manifest is None else {"_verified_manifest":verified_manifest}
    if mode == "production" and gender == "male" and race in ACTIVE_MALE:
        return Generator(root, ACTIVE_MALE[race], MAN, **options)
    return Generator(root, **options)

def resource_signature(root, manifest):
    result = []
    for path in runtime_resources(manifest):
        st = (root / path).stat()
        result.append((st.st_size, st.st_mtime_ns, st.st_ctime_ns, st.st_ino))
    return tuple(result)

def adopt_generator(composer, g):
    key = (g.provenance["catalogueSha256"], g.provenance["resourceManifestSha256"])
    if composer.snapshot != key:
        if composer.snapshot is None or composer.snapshot[1] != key[1]:
            composer.cache.bind_manifest(g.manifest)
        composer.graphics, composer.engine = g._prepared()
        composer.catalogue, composer.manifest = g.catalogue, g.manifest
        composer.snapshot = key

def generator_cached(root, race, gender, mode, session):
    key = (race, gender, mode)
    if key not in session["generators"]:
        # At most the eight supported identities, with one shared bounded
        # native image cache. Never retain player or draft data.
        if len(session["generators"]) >= 8:
            raise ValueError("BATCH_IDENTITY_LIMIT")
        verified = None
        if session["generators"]:
            previous = next(iter(session["generators"].values()))
            if resource_signature(root, previous.manifest) == session["signature"]:
                verified = previous.manifest
            else:
                session["generators"].clear()
                session["composer"] = Composer(root)
        g = generator_for_identity(root, race, gender, mode, verified)
        session["generators"][key] = g
        session["signature"] = resource_signature(root, g.manifest)
    return session["generators"][key]

def generate_master_batch(request, session, root, race, gender, mode):
    count = request.get("count")
    if mode != "production" or gender != "male" or race not in ACTIVE_MALE or type(count) is not int or not 1 <= count <= 8:
        raise ValueError("INVALID_BATCH_REQUEST")
    stage = Path(request["stage"])
    if not stage.is_absolute() or not stage.is_dir() or stage.is_symlink() or not stage.name.startswith(".stage-"):
        raise ValueError("INVALID_BATCH_STAGE")
    start = time.perf_counter()
    g = generator_cached(root, race, gender, mode, session)
    composer = session["composer"]
    adopt_generator(composer, g)
    row = next((r for r in g.catalogue["species"] if (r["speciesId"],r["gender"]) == (race,gender)), None)
    prepared = time.perf_counter()
    items = []
    totals = {"preparationMs":0, "compositionMs":0, "encodingMs":0}
    for _ in range(count):
        result = g.generate(race, gender, mode=mode)
        if not result["ok"]:
            items.append({"ok":False,"code":result["diagnostics"][0]["code"]})
            continue
        config = result["config"]
        try:
            # Generated config already passed full POR02 validation.
            # The exact generator-owned row and snapshot are used only here.
            if row is None or config["provenance"] != g.provenance:
                raise ValueError("INVALID_GRAPHIC_IDENTITY")
            result = composer.compose({"config":config,"mode":mode,"context":{}},
                                      studio_stage=stage, generated_row=row)
            metrics = result["metrics"]
            for key in totals:
                totals[key] += metrics[key]
            items.append({"ok":True,"config":config,"file":result["file"],
                "verification":{"width":512,"height":512,"mode":"RGBA",
                    "pngSha256":metrics["pngSha256"],"pixelSha256":metrics["pixelSha256"],
                    "alphaStatus":metrics["alphaStatus"],"provenance":result["provenance"]}})
        except Rejected as exc:
            items.append({"ok":False,"code":exc.diagnostics[0]["code"]})
        except (OSError, ValueError, KeyError):
            items.append({"ok":False,"code":"HISTORICAL_REFERENCE_UNAVAILABLE"})
        except Exception:
            items.append({"ok":False,"code":"COMPOSITION_FAILED"})
    return {"ok":True,"items":items,"timing":{"count":count,"setupMs":(prepared-start)*1000,**totals}}

def handle(request, session=None):
    root = Path.cwd()
    mode = request["mode"]
    if mode not in ("production", "qualification"):
        raise ValueError("INVALID_MODE")
    race, gender = request["race"], request["gender"]
    action = request["action"]
    if action == "generate-master-batch" and session is not None:
        return generate_master_batch(request, session, root, race, gender, mode)
    if action == "catalogue-reference":
        # Reference comparison only. Resources are verified when a new master is produced.
        sha = ACTIVE_MALE.get(race, CAT) if mode == "production" and gender == "male" else CAT
        def read(kind, expected):
            data = local_bytes(root, f"docs/architecture/por01/bundle/{kind}-{expected}.json")
            if digest(data) != expected:
                raise ValueError("ARCHIVE_DIGEST_MISMATCH")
            return json.loads(data)
        catalogue, manifest = read("catalogue", sha), read("manifest", MAN)
        if catalogue["resourceManifestSha256"] != MAN or catalogue["assetCommit"] != manifest["assetCommit"]:
            raise ValueError("MANIFEST_MISMATCH")
        if session is not None and gender == "male" and session["generators"]:
            # Detect changes between previews without rehashing every asset.
            if resource_signature(root, manifest) != session["signature"]:
                session["generators"].clear()
                session["composer"] = Composer(root)
                session["signature"] = None
        row = next((r for r in catalogue["species"] if (r["speciesId"], r["gender"]) == (race, gender)),
                   {"speciesId": race, "gender": gender, "status": "unavailable"})
        provenance = {"catalogueId": catalogue["catalogueId"], "catalogueVersion": catalogue["catalogueVersion"],
                      "catalogueSha256": sha, "resourceManifestSha256": MAN,
                      "assetCommit": manifest["assetCommit"], **engine_identity(manifest)}
        # No catalogue body needed by the R2 caller, only authoritative identity/status.
        return {"ok": True, "catalogue": {"speciesId": race, "gender": gender, "status": row["status"]},
                "provenance": provenance, "experimental": mode == "qualification",
                "generationAllowed": row["status"] == "homologated"}
    if action in ("validate", "validate-production", "preview", "verify-composition", "compose-master"):
        if action in ("verify-composition", "compose-master", "validate-production") and mode != "production":
            return {"ok": False, "code": "PRODUCTION_MODE_REQUIRED"}
        config = request["config"]
        errors = validate_player({"race_id": race, "gender": gender, "portrait_config": config}, permanent_paths=set())
        if errors:
            return {"ok": False, "code": errors[0]["code"]}
        composer = Composer(root) if session is None else session["composer"]
        try:
            # A generated batch and its composer use the same frozen catalogue.
            # Reuse the already verified manifest and prepared graphics, but only
            # when both content-addressed references match exactly.
            if session is not None:
                g = session["generators"].get((race, gender, mode))
                if g is not None:
                    key = (config["provenance"]["catalogueSha256"], config["provenance"]["resourceManifestSha256"])
                    if key == (g.provenance["catalogueSha256"], g.provenance["resourceManifestSha256"]):
                        adopt_generator(composer, g)
            if action in ("validate", "validate-production"):
                composer.prepare(config, mode)
                return {"ok": True, "config": config}
            result = composer.compose({"config": config, "mode": mode, "context": {}})
            if action in ("verify-composition", "compose-master"):
                # Composer has decoded the full PNG and verified exact pixels, RGBA and nonempty alpha.
                metrics = result["metrics"]
                response = {"ok": True, "verification": {"width": 512, "height": 512, "mode": "RGBA",
                        "pngSha256": metrics["pngSha256"], "pixelSha256": metrics["pixelSha256"],
                        "alphaStatus": metrics["alphaStatus"], "provenance": result["provenance"]}}
                if action == "compose-master":
                    response["png"] = result["png"]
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
        g = generator_cached(root, race, gender, mode, session)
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
    # Private Studio process: immutable reference and bounded image caches only.
    session = {"composer": Composer(Path.cwd()), "generators": {}, "signature": None}
    for line in sys.stdin:
        if len(line.encode("utf-8")) > 262144:
            raise ValueError("BATCH_REQUEST_TOO_LARGE")
        request = json.loads(line)
        if request.get("mode") != "production" or request.get("action") not in ("generate", "verify-composition", "compose-master", "validate-production", "catalogue-reference", "generate-master-batch"):
            raise ValueError("INVALID_BATCH_ACTION")
        try:
            result = handle(request, session)
        except (OSError, ValueError, KeyError):
            session = {"composer": Composer(Path.cwd()), "generators": {}, "signature": None}
            result = {"ok":False,"code":"HISTORICAL_REFERENCE_UNAVAILABLE"}
        print(json.dumps(result), flush=True)

if __name__ == "__main__":
    if sys.argv[1:] == ["--batch"]:
        serve_batch()
    else:
        print(json.dumps(main()))
