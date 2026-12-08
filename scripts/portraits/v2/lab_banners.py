"""Local Portrait Lab adapter for the H04 banner delivery (catalogue V6)."""
import io
from functools import lru_cache
import gc
import json
import re
from pathlib import Path
from PIL import Image

BASE = Path("assets/teams/banners")
INSTALL = "Installe la livraison BB-bannieres-livraison-complete-H04.zip à la racine du dépôt, puis actualise le catalogue."
ENGINE = ("renderer.py", "catalogue.py", "motifs.py", "placement_h03.py", "recolor_emblems_r03.py", "perf_cache.py")

@lru_cache(maxsize=1)
def read_catalogue(root):
    return json.loads((root / BASE / "catalogue.json").read_text(encoding="utf-8"))

def drawings(catalogue):
    return [d for entry in catalogue["emblems"] for d in (entry, *entry.get("variants", []))]

def asset(root, path):
    base = (root / BASE).resolve()
    target = (root / path).resolve()
    if not target.is_relative_to(base):
        raise ValueError("Chemin de ressource bannière invalide")
    return target

def installed_catalogue(root):
    c = read_catalogue(root)
    if c.get("catalogueVersion") != 6:
        raise FileNotFoundError("Catalogue V6 non installé. " + INSTALL)
    return c

def public_catalogue(root):
    try:
        c = installed_catalogue(root)
        paths = [root / "scripts/teams/banners" / name for name in ENGINE]
        paths.append(root / BASE / "emblem-placement-h03.json")
        for b in c["shapes"]:
            paths.extend(asset(root, b["assets"][k]) for k in ("base", "fabric-mask", "trim-mask", "lighting", "hardware", "wear-mask"))
        paths.extend(asset(root, m["path"]) for m in c["motifs"])
        for e in drawings(c):
            paths.extend(asset(root, e["assets"][k]) for k in ("neutral", "maskPrimary", "maskSecondary", "maskProtected"))
        missing = sum(not p.is_file() for p in paths)
        if missing:
            return {"ready": False, "error": f"{missing} ressources H04 manquantes. " + INSTALL}
        def item(e):
            return {k: e[k] for k in ("id", "label", "revision") if k in e}
        return {"ready": True, "catalogueVersion": 6, "canvas": c["canvas"],
                "shapes": [item(b) for b in c["shapes"]],
                "motifs": [item(m) for m in c["motifs"]],
                "emblems": [{**item(e), "family": e["family"], "variant": bool(e.get("subjectId"))} for e in drawings(c)],
                "families": c["emblemDesign"]["families"]}
    except (OSError, KeyError, ValueError, TypeError):
        return {"ready": False, "error": INSTALL}

def selection(c, params):
    required = {"shape", "motif", "primary", "secondary"}
    if not required <= params.keys() or set(params) - required - {"emblem"}:
        raise ValueError("Paramètres de bannière invalides")
    for key in ("primary", "secondary"):
        if not re.fullmatch(r"#[0-9a-fA-F]{6}", params[key]):
            raise ValueError("Couleurs attendues : #RRGGBB")
    for key, entries in (("shape", c["shapes"]), ("motif", c["motifs"]), ("emblem", drawings(c))):
        if key == "emblem" and not params.get(key):
            continue
        if params[key] not in {e["id"] for e in entries}:
            raise ValueError(f"Identifiant inconnu : {key}")
    return params

def png(image):
    buf = io.BytesIO()
    image.save(buf, format="PNG", compress_level=1)
    return buf.getvalue()

@lru_cache(maxsize=1)
def session_renderer(root):
    # Lazy import: missing delivery never prevents opening the portrait lab.
    from scripts.teams.banners.perf_cache import CachedBannerRenderer
    return CachedBannerRenderer(root)

@lru_cache(maxsize=98)
def thumbnail(root, emblem_id):
    c = installed_catalogue(root)
    e = next((e for e in drawings(c) if e["id"] == emblem_id), None)
    if e is None:
        raise ValueError("Emblème inconnu")
    with Image.open(asset(root, e["assets"]["neutral"])) as source:
        image = source.convert("RGBA")
        image.thumbnail((128, 128), Image.Resampling.LANCZOS)
    return png(image)

@lru_cache(maxsize=6)
def render_png(root, shape, motif, primary, secondary, emblem):
    return png(session_renderer(root).render(shape, motif, primary, secondary, emblem))

def refresh_caches():
    render_png.cache_clear()
    thumbnail.cache_clear()
    session_renderer.cache_clear()
    read_catalogue.cache_clear()
    # The per-instance LRU wrappers form cycles; release their arrays on refresh.
    gc.collect()

def dispatch(handler, root, path, params):
    """Only invoked for /banners and /api/banners/* by the existing local server."""
    if path == "/banners" and not params:
        handler.send_bytes(200, "text/html; charset=utf-8", (root / "tools/portrait-lab/banners.html").read_bytes())
        return
    if path == "/api/banners/catalogue" and not params:
        refresh_caches()
        handler.json(public_catalogue(root))
        return
    if path not in ("/api/banners/render", "/api/banners/emblem"):
        handler.json({"error": "Route bannière inconnue"}, 404)
        return
    try:
        c = installed_catalogue(root)
        if path == "/api/banners/emblem":
            if set(params) != {"id"}:
                raise ValueError("Identifiant d'emblème requis")
            body = thumbnail(root, params["id"])
        else:
            p = selection(c, params)
            body = render_png(root, p["shape"], p["motif"], p["primary"].lower(),
                              p["secondary"].lower(), p.get("emblem") or None)
        handler.send_bytes(200, "image/png", body)
    except (FileNotFoundError, ImportError) as exc:
        handler.json({"error": INSTALL + " (" + str(exc) + ")"}, 503)
