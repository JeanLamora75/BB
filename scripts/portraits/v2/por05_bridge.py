"""Bounded JSON-line bridge to the existing POR04 cache and POR03 composer."""
from contextlib import contextmanager
import base64
import json
import re
import sys
from pathlib import Path
from PIL import features, __version__ as pillow_version
from .por03.composer import Composer, Rejected
from .por04_cache import DiskCache, PortraitCache, encoder_options
from .por04_hashes import render_hash

class DependencyFailure(Exception):
    def __init__(self, dependency, code):
        self.dependency, self.code = dependency, code
        super().__init__(code)

def attributed(dependency, fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except (DependencyFailure, Rejected):
        raise
    except TimeoutError:
        raise DependencyFailure(dependency, "SERVICE_BUSY") from None
    except FileNotFoundError:
        raise DependencyFailure(dependency, "RESOURCE_UNAVAILABLE" if dependency == "python" else "CACHE_UNAVAILABLE") from None
    except Exception:
        raise DependencyFailure(dependency, "CACHE_UNAVAILABLE" if dependency == "cache" else "RENDER_FAILED") from None

class AttributedDisk:
    """Tag only failures originating at the existing POR04 disk boundary."""
    def __init__(self, disk):
        self.disk = disk

    def __getattr__(self, name):
        value = getattr(self.disk, name)
        if not callable(value):
            return value
        return lambda *a, **kw: attributed("cache", value, *a, **kw)

    @contextmanager
    def guard(self, *args, **kwargs):
        # Do not attribute exceptions thrown by the guarded body to the lock.
        cm = attributed("cache", self.disk.guard, *args, **kwargs)
        value = attributed("cache", cm.__enter__)
        try:
            yield value
        except BaseException:
            info = sys.exc_info()
            if not attributed("cache", cm.__exit__, *info):
                raise
        else:
            attributed("cache", cm.__exit__, None, None, None)

def handle(cache, packet):
    request = packet["request"]
    p = packet["profile"]
    fmt, size = p["format"], p["size"]
    profile = "lossless" if p["lossless"] else "Q" + str(p["quality"])
    options = encoder_options(fmt, profile)
    keys = attributed("python", cache.project, cache.composer, request)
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
        result = attributed("python", cache.render, request, size, fmt, profile)
        if result["renderHash"] != key:
            raise ValueError("RENDER_MISMATCH")
        data = result["bytes"]
    else:
        raise ValueError("INVALID_ACTION")
    return {"associated": True, "renderId": key, "revision": keys["compositionHash"],
            **({"bytes": base64.b64encode(data).decode("ascii")} if data is not None else {})}

def main():
    root = Path.cwd().resolve()
    cache = PortraitCache(AttributedDisk(DiskCache(Path(sys.argv[1]), root)), Composer(root))
    for line in sys.stdin:
        try:
            packet = json.loads(line)
            result = handle(cache, packet)
        except DependencyFailure as exc:
            result = {"error": exc.code, "dependency": exc.dependency}
        except Rejected as exc:
            codes = {d.get("code") for d in exc.diagnostics}
            if codes & {"ADAPTER_UNAVAILABLE", "EQUIPMENT_NOT_HOMOLOGATED", "CATALOGUE_UNAVAILABLE"}:
                code = "UNSUPPORTED_CATALOGUE"
            elif any("RESOURCE" in str(c) or "ARCHIVE" in str(c) or "REVISION_UNAVAILABLE" in str(c) for c in codes):
                code = "RESOURCE_UNAVAILABLE"
            else:
                code = "INVALID_CONFIG"
            result = {"error": code}
            # Forward bounded machine-readable diagnostics without exposing paths
            # or arbitrary exception text to portrait clients.
            diagnostic = exc.diagnostics[0] if exc.diagnostics else {}
            detail = diagnostic.get("detail", "")
            reason = diagnostic.get("code", "")
            if isinstance(reason, str) and re.fullmatch(r"[A-Z0-9_]{1,100}", reason):
                result["diagnostic"] = reason
                if isinstance(detail, str) and re.fullmatch(r"EQUIPMENT_[A-Z0-9_]+(?::(?:data|locales|scripts|assets)/[a-zA-Z0-9_./-]+)?", detail) and len(detail) <= 240:
                    result["diagnostic"] += ":" + detail
        except FileNotFoundError:
            result = {"error": "RESOURCE_UNAVAILABLE"}
        except TimeoutError:
            result = {"error": "SERVICE_BUSY", "dependency": "python"}
        except OSError:
            result = {"error": "RENDER_FAILED", "dependency": "python"}
        except Exception:
            result = {"error": "RENDER_FAILED"}
        print(json.dumps(result, separators=(",", ":")), flush=True)

if __name__ == "__main__":
    main()
