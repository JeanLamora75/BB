"""Read-only POR01 to native V2 adapter; no generation or persistence."""
import base64
import io
import json
import platform
import os
import psutil
import zlib
import re
import time
import uuid
from pathlib import Path
from PIL import Image, __version__ as pillow_version
from ..por01.bundle import canonical, digest, local_bytes, runtime_resources
from ..por01.graphics import PreparedGraphics
from ..por01.validation import validate_structure
from ..por01.engine_revision import engine_identity
from ..lab_cache import local_session
from .resource_cache import ResourceCache
from .chromatic_cache import chromatic_session
from .resize_cache import resize_session
from .equipment_refs import verify_equipment_refs
from .master_alpha import apply_master_alpha, AlphaError
from .. import portrait_lab, lab_orc, lab_elf, lab_dwarf

class Rejected(ValueError):
    def __init__(self, diagnostics):
        self.diagnostics = diagnostics
        super().__init__(str(diagnostics))

def reject(code, **details):
    raise Rejected([dict(code=code, **details)])

def native_selection(config, row):
    result = {}
    for key, slot in row["slots"].items():
        if key in ("scar", "tattoo"):
            marks = config["markings"]["scars" if key == "scar" else "tattoos"]
            ref = marks[0] if marks else None
        else:
            ref = config["components"][key]
        if ref is None:
            result[key] = "NONE" if row["speciesId"] != "human" else ""
        else:
            result[key] = next(o["nativeId"] for o in slot["options"]
                               if o["id"] == ref["id"] and o["revision"] == ref["revision"])
    result.update({k:v["id"] for k,v in config["palettes"].items()})
    if "compatibility" in row:
        # Explicit absence prevents the Lab from inheriting hair_color into brow_color.
        for role in ("hair_color", "brow_color", "beard_color"):
            result.setdefault(role, "")
    return result

class Composer:
    def __init__(self, root):
        self.root = Path(root).resolve()
        self.snapshot = None
        self.cache = ResourceCache(self.root)

    def archive(self, kind, sha):
        if not re.fullmatch("[a-f0-9]{64}", sha):
            reject("INVALID_ARCHIVE_REFERENCE")
        data = local_bytes(self.root, f"docs/architecture/por01/bundle/{kind}-{sha}.json")
        if digest(data) != sha:
            reject("ARCHIVE_DIGEST_MISMATCH", kind=kind)
        return json.loads(data)

    def prepare(self, config, mode):
        errors = validate_structure(config)
        if errors:
            raise Rejected(errors)
        p = config["provenance"]
        key = (p["catalogueSha256"], p["resourceManifestSha256"])
        if self.snapshot != key:
            catalogue = self.archive("catalogue", key[0])
            manifest = self.archive("manifest", key[1])
            # Verify local snapshot before activating the private native cache.
            for path, sha in runtime_resources(manifest).items():
                if digest(local_bytes(self.root, path)) != sha:
                    reject("RESOURCE_DIGEST_MISMATCH", resource=path)
            self.graphics = PreparedGraphics(catalogue, manifest, self.root)
            self.catalogue, self.manifest = catalogue, manifest
            self.engine = engine_identity(manifest)
            self.cache.bind_manifest(manifest)
            self.snapshot = key
        errors = self.graphics.validate(config, production=mode=="production", verify_resources=False)
        errors += [{"code":"ENGINE_REVISION_UNAVAILABLE","field":k} for k,v in self.engine.items() if p.get(k)!=v]
        if errors:
            raise Rejected(errors)
        return next(r for r in self.catalogue["species"] if
                    (r["speciesId"], r["gender"]) == (config["identity"]["speciesId"], config["identity"]["gender"]))

    def compose(self, request, *, studio_stage=None, generated_row=None):
        if request.get("portrait_path") is not None:
            reject("CUSTOM_PORTRAIT_PROTECTED")
        mode = request.get("mode", "production")
        if mode not in ("qualification", "production"):
            reject("INVALID_MODE")
        config = request.get("config")
        started = time.perf_counter()
        cold = self.snapshot != (config.get("provenance", {}).get("catalogueSha256"), config.get("provenance", {}).get("resourceManifestSha256")) if isinstance(config, dict) else True
        if generated_row is None:
            row = self.prepare(config, mode)
        else:
            # Only called in-process with the exact result of Generator.generate.
            # Do not expose this argument via the request or the public adapter.
            p = config["provenance"]
            if (studio_stage is None or mode != "production"
                    or self.snapshot != (p["catalogueSha256"], p["resourceManifestSha256"])
                    or generated_row["status"] != "homologated"
                    or (generated_row["speciesId"], generated_row["gender"]) !=
                       (config["identity"]["speciesId"], config["identity"]["gender"])):
                reject("INVALID_GRAPHIC_IDENTITY")
            row = generated_row
        prepared = time.perf_counter()
        species = row["speciesId"]
        if row["gender"] != "male":
            reject("ADAPTER_UNAVAILABLE")
        params = native_selection(config, row)
        context = request.get("context", {})
        if not isinstance(context, dict) or set(context) - {"position", "team_primary", "team_secondary", "helmet_visible"}:
            reject("INVALID_CONTEXT")
        if any(not isinstance(v,str) for v in context.values()):
            reject("INVALID_CONTEXT")
        if not context.get("position") and any(context.get(k) for k in ("team_primary","team_secondary")):
            reject("CONTEXT_POSITION_REQUIRED")
        equipment_refs = {}
        if context.get("position"):
            try:
                equipment_refs = verify_equipment_refs(self.root, self.manifest, species)
                if mode == "production":
                    reject("EQUIPMENT_NOT_HOMOLOGATED")
            except Rejected:
                raise
            except (ValueError, OSError, KeyError) as exc:
                reject("EQUIPMENT_REFERENCE_INVALID", detail=str(exc))
        params.update(context)
        before_profile = {k:dict(v) for k,v in self.cache.profile.items()} if studio_stage is None else {}
        start = time.perf_counter()
        with local_session(self.cache), chromatic_session(self.cache), resize_session(self.cache):
            if species == "human":
                if self.root != portrait_lab.ROOT:
                    reject("HUMAN_ROOT_UNSUPPORTED")
                image = portrait_lab.render(params, portrait_lab.catalog())
            else:
                image = {"orc":lab_orc, "elf":lab_elf, "dwarf":lab_dwarf}[species].render_selection(self.root, params)
        # User-approved CA24 waiver: opaque native backgrounds are permitted.
        # Preserve native alpha and apply a frozen silhouette only when supplied.
        alpha_status = "PASS"
        try:
            image = apply_master_alpha(self.root, image, row["template"], self.manifest, row.get("silhouette"))
        except AlphaError as exc:
            if str(exc) != "APPROVED_SILHOUETTE_REQUIRED":
                reject(str(exc))
            alpha_status = "OPAQUE_BACKGROUND_ACCEPTED"
        composed = time.perf_counter()
        cache_profile = {k:{field:value-before_profile.get(k,{}).get(field,0) for field,value in stats.items()} for k,stats in self.cache.profile.items()} if studio_stage is None else {}
        if image.mode != "RGBA" or image.size != (512,512) or not image.getchannel("A").getbbox():
            reject("INVALID_MASTER")
        output = io.BytesIO()
        compression = 1 if studio_stage is not None else 6
        image.save(output, format="PNG", optimize=False, compress_level=compression)
        data = output.getvalue()
        # Only the internal Studio path delegates PNG decoding and pixel
        # comparison to the mandatory Node store verification. Public POR03
        # and historical reproduction retain the original independent check.
        if studio_stage is None:
            with Image.open(io.BytesIO(data)) as check:
                check.load()
                if check.format != "PNG" or check.mode != "RGBA" or check.size != (512,512) or check.tobytes() != image.tobytes():
                    reject("INVALID_MASTER")
            transfer = {"png":base64.b64encode(data).decode("ascii")}
        else:
            if len(data) > 2*1024*1024:
                reject("INVALID_MASTER")
            name = uuid.uuid4().hex + ".png"
            with (studio_stage / name).open("xb") as file:
                file.write(data)
            transfer = {"file":name}
        return {"ok":True,**transfer,
                "metrics":{"cold":cold,"preparationMs":(prepared-started)*1000,"compositionMs":(composed-start)*1000,"encodingMs":(time.perf_counter()-composed)*1000,"pngSha256":digest(data),"pixelSha256":digest(image.tobytes()),"rssMiB":psutil.Process(os.getpid()).memory_info().rss/(1024*1024) if studio_stage is None else None,"workerPid":os.getpid(),"alphaStatus":alpha_status,"alphaExtrema":image.getchannel("A").getextrema() if studio_stage is None else None,"nativeSelection":params,"cacheProfile":cache_profile,"cacheBytes":self.cache.bytes,"cacheHits":self.cache.hits,"cacheMisses":self.cache.misses},
                "provenance":{**config["provenance"],"python":platform.python_version(),"pillow":pillow_version,
                              "platform":platform.platform(),"pngCompression":compression,"zlib":zlib.ZLIB_RUNTIME_VERSION,"context":context,"equipmentReferences":equipment_refs}}

