"""Bounded JSON-line bridge to the existing POR04 cache and POR03 composer."""
import base64
import json
import sys
from pathlib import Path
from PIL import features, __version__ as pillow_version
from .por03.composer import Composer, Rejected
from .por04_cache import DiskCache, PortraitCache, encoder_options
from .por04_hashes import render_hash

def handle(cache, packet):
    request = packet["request"]
    p = packet["profile"]
    fmt, size = p["format"], p["size"]
    profile = "lossless" if p["lossless"] else "Q" + str(p["quality"])
    options = encoder_options(fmt, profile)
    keys = cache.project(cache.composer, request)
    encoder = {"options": options, "pillow": pillow_version,
               "webp": features.version("webp"), "zlib": features.version("zlib"),
               "resampling": "LANCZOS-v1"}
    key = render_hash(keys["compositionHash"], size, fmt, encoder)
    expected = packet.get("renderId")
    if expected is not None and expected != key:
        return {"associated": False}
    if packet["action"] == "inspect":
        with cache.disk.guard("L3", key, 0):
            data = cache.disk.get("L3", key, size, fmt)
    elif packet["action"] == "render":
        result = cache.render(request, size, fmt, profile)
        if result["renderHash"] != key:
            raise ValueError("RENDER_MISMATCH")
        data = result["bytes"]
    else:
        raise ValueError("INVALID_ACTION")
    return {"associated": True, "renderId": key, "revision": keys["compositionHash"],
            **({"bytes": base64.b64encode(data).decode("ascii")} if data is not None else {})}

def main():
    root = Path.cwd().resolve()
    cache = PortraitCache(DiskCache(Path(sys.argv[1]), root), Composer(root))
    for line in sys.stdin:
        try:
            packet = json.loads(line)
            result = handle(cache, packet)
        except Rejected as exc:
            codes = {d.get("code") for d in exc.diagnostics}
            if codes & {"ADAPTER_UNAVAILABLE", "EQUIPMENT_NOT_HOMOLOGATED", "CATALOGUE_UNAVAILABLE"}:
                code = "UNSUPPORTED_CATALOGUE"
            elif any("RESOURCE" in str(c) or "ARCHIVE" in str(c) or "REVISION_UNAVAILABLE" in str(c) for c in codes):
                code = "RESOURCE_UNAVAILABLE"
            else:
                code = "INVALID_CONFIG"
            result = {"error": code}
        except FileNotFoundError:
            result = {"error": "RESOURCE_UNAVAILABLE"}
        except TimeoutError:
            result = {"error": "SERVICE_BUSY"}
        except OSError:
            result = {"error": "CACHE_UNAVAILABLE"}
        except Exception:
            result = {"error": "RENDER_FAILED"}
        print(json.dumps(result, separators=(",", ":")), flush=True)

if __name__ == "__main__":
    main()
