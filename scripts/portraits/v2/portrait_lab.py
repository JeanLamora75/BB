"""Local exploratory portrait lab; never publishes or certifies candidates."""
import argparse
import io
import json
import random
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from PIL import Image, ImageChops
from .compositor import compose
from .lab_chromatic import tint
from .lab_context import inventory, render_pilosity, scar_options, apply_scar, approved_context
from .lab_catalog import discover, approvals, preferred, identity
from .lab_cache import LabCache, local_session, session_cached, open_image
from . import lab_equipment

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "assets/portraits/species/human/male"
BASE = ASSETS / "base/human-male-base-original.png"
UI = ROOT / "tools/portrait-lab/index.html"
SLOTS = {"eyes": "Yeux", "eyebrows": "Sourcils", "noses": "Nez",
         "mouths": "Bouche", "tattoo": "Tatouage", "hair": "Cheveux"}

def catalog(assets=ASSETS):
    return discover(assets)

@session_cached
def hair_palettes():
    data = json.loads((ROOT / "assets/portraits/palettes/hair.json").read_text(encoding="utf-8"))
    return {p["id"]: (p["labelFr"], tuple(bytes.fromhex(p["colors"]["hair-base"].lstrip("#"))))
            for p in data["hairPalettes"]}

@session_cached
def palette_stops(palette_id):
    data = json.loads((ROOT / "assets/portraits/palettes/hair.json").read_text(encoding="utf-8"))
    p=next(p for p in data["hairPalettes"] if p["id"]==palette_id)
    return tuple(tuple(bytes.fromhex(p["colors"][role].lstrip("#"))) for role in ("hair-shadow","hair-base","hair-highlight"))

def tint_hair(layer, path, slot, palette_id):
    if not palette_id:
        return layer
    palettes = hair_palettes()
    if palette_id not in palettes:
        raise ValueError("Palette de pilosite inconnue")
    mask_path = ASSETS / "masks" / slot / "color-candidates" / path.name.replace("-layer", "-color-mask")
    with open_image(mask_path) as source:
        if source.size != layer.size or source.mode != "L":
            raise ValueError(f"Masque chromatique incompatible : {path.name} ({source.mode}, {source.size})")
        # Candidate masks may encode binary support on partially opaque edges.
        # Intersect with the actual alpha, never extend the declared support.
        mask = ImageChops.darker(source, layer.getchannel("A"))
        if not mask.getbbox():
            raise ValueError(f"Masque chromatique vide : {path.name}")
        return tint(layer, mask, palette_stops(palette_id))

def render(selection, entries, base_path=BASE):
    selection = dict(selection)
    equipment = {key: selection.pop(key) for key in lab_equipment.KEYS if key in selection}
    pilosity = selection.pop("pilosity", "")
    scar = selection.pop("scar", "")
    beard_color = selection.pop("beard_color", "")
    hair_color = selection.pop("hair_color", "")
    brow_color = selection.pop("brow_color", hair_color)
    if any(v and v not in hair_palettes() for v in (hair_color, brow_color, beard_color)):
        raise ValueError("Palette de pilosite inconnue")
    if set(selection) != set(entries):
        raise ValueError("Selection incomplete ou inconnue")
    with open_image(base_path) as source:
        if source.format != "PNG" or source.mode != "RGBA" or source.width != source.height:
            raise ValueError("Gabarit PNG RGBA carre requis")
        result = source.resize((512, 512), Image.Resampling.LANCZOS)
    for slot in SLOTS:
        if slot == "tattoo" and scar:
            result = apply_scar(ROOT, result, scar)
        if slot == "hair" and pilosity:
            mouth_path = entries["mouths"][selection["mouths"]]
            nose_path = ASSETS / "masks/noses/candidates/lot1-v3" / (selection["noses"] + "-protection.png")
            rgb = palette_stops(beard_color) if beard_color else None
            with open_image(mouth_path) as mouth, open_image(nose_path) as nose:
                result = render_pilosity(ROOT, result, pilosity, mouth_path, mouth, nose, rgb)
        key = selection[slot]
        if key not in entries[slot]:
            raise ValueError(f"Asset inconnu : {slot}")
        path = entries[slot][key]
        if path is None:
            continue
        with open_image(path) as layer:
            if layer.format != "PNG" or layer.mode != "RGBA" or layer.size != (512, 512):
                raise ValueError(f"Calque incompatible : {path.name}")
            if slot in ("hair", "eyebrows"):
                color = hair_color if slot == "hair" else brow_color
                layer = tint_hair(layer, path, slot, color)
            # Exploratory alpha footprint only; not an independently authorized support mask.
            support = layer.getchannel("A")
            if slot == "tattoo":
                mask = path.parents[5] / "masks/markings/tattoos/candidates" / path.parent.name / path.name.replace("-layer", "-alpha")
                with open_image(mask) as declared:
                    if declared.mode != "L" or declared.size != (512, 512):
                        raise ValueError("Masque tatouage incompatible")
                    support = declared.copy()
            _, result = compose(result, [layer], support, "skin-overlay" if slot == "tattoo" else "standard-overlay")
    return lab_equipment.apply_equipment(ROOT, result, base_path, equipment)

def batch(entries, count, seed=None):
    if type(count) is not int or not 1 <= count <= 50:
        raise ValueError("Nombre attendu : 1 a 50")
    keys = list(entries)
    choices = [list(entries[k]) for k in keys]
    total = 1
    for options in choices:
        total *= len(options)
    if count > total:
        raise ValueError("Pas assez de combinaisons distinctes")
    rng = random.Random(seed)
    rows = []
    for index in rng.sample(range(total), count):
        row = {}
        for key, options in reversed(list(zip(keys, choices))):
            index, offset = divmod(index, len(options))
            row[key] = options[offset]
        rows.append(row)
    return rows

def handler(entries=None):
    cache = LabCache(ROOT)

    class Handler(BaseHTTPRequestHandler):
        def send_bytes(self, status, mime, body):
            self.send_response(status)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)

        def json(self, data, status=200):
            self.send_bytes(status, "application/json; charset=utf-8", json.dumps(data, ensure_ascii=False).encode())

        def do_GET(self):
            with local_session(cache):
                self.dispatch()

        def dispatch(self):
            try:
                url = urlsplit(self.path)
                query = parse_qs(url.query, keep_blank_values=True, strict_parsing=True)
                if any(len(v) != 1 for v in query.values()):
                    raise ValueError("Parametre repete")
                params = {k: v[0] for k, v in query.items()}
                if url.path == "/banners" or url.path.startswith("/api/banners/"):
                    from . import lab_banners
                    lab_banners.dispatch(self, ROOT, url.path, params)
                    return
                if url.path == "/api/species" and params.pop("refresh", None) == "1":
                    cache.clear()
                if url.path in ("/api/catalog", "/api/render", "/api/random"):
                    active = catalog() if entries is None else entries
                    if url.path != "/api/render":
                        approved = approvals(ROOT, active) if entries is None else set()
                        defaults = preferred(active, approved)
                if url.path == "/elf" and not params:
                    self.send_bytes(200, "text/html; charset=utf-8", (UI.parent / "unified.html").read_bytes())
                elif url.path.startswith("/api/elf/"):
                    from . import lab_elf
                    if url.path == "/api/elf/catalog" and not params:
                        self.json(lab_elf.catalog(ROOT))
                    elif url.path == "/api/elf/random":
                        self.json(lab_elf.random_rows(ROOT, params))
                    elif url.path == "/api/elf/render":
                        output = io.BytesIO()
                        lab_elf.render_selection(ROOT, params).save(output, format="PNG")
                        self.send_bytes(200, "image/png", output.getvalue())
                    else:
                        self.json({"error": "Route elfique inconnue"}, 404)
                elif url.path == "/dwarf" and not params:
                    self.send_bytes(200, "text/html; charset=utf-8", (UI.parent / "unified.html").read_bytes())
                elif url.path.startswith("/api/dwarf/"):
                    from . import lab_dwarf
                    if url.path == "/api/dwarf/catalog" and not params:
                        self.json(lab_dwarf.catalog(ROOT))
                    elif url.path == "/api/dwarf/random":
                        self.json(lab_dwarf.random_rows(ROOT, params))
                    elif url.path == "/api/dwarf/render":
                        output = io.BytesIO()
                        lab_dwarf.render_selection(ROOT, params).save(output, format="PNG")
                        self.send_bytes(200, "image/png", output.getvalue())
                    else:
                        self.json({"error": "Route nain inconnue"}, 404)
                elif url.path == "/orc" and not params:
                    self.send_bytes(200, "text/html; charset=utf-8", (UI.parent / "unified.html").read_bytes())
                elif url.path.startswith("/api/orc/"):
                    from . import lab_orc
                    if url.path == "/api/orc/catalog" and not params:
                        self.json(lab_orc.catalog(ROOT))
                    elif url.path == "/api/orc/random":
                        self.json(lab_orc.random_rows(ROOT, params))
                    elif url.path == "/api/orc/render":
                        output = io.BytesIO()
                        lab_orc.render_selection(ROOT, params).save(output, format="PNG")
                        self.send_bytes(200, "image/png", output.getvalue())
                    else:
                        self.json({"error": "Route orc inconnue"}, 404)
                elif url.path == "/" and not params:
                    self.send_bytes(200, "text/html; charset=utf-8", (UI.parent / "unified.html").read_bytes())
                elif url.path == "/api/species" and params == {"list": "1"}:
                    from .species_catalog import INDEX, RACES, validate_species_races
                    index = json.loads((ROOT / INDEX).read_text(encoding="utf-8"))
                    validate_species_races(index, json.loads((ROOT / RACES).read_text(encoding="utf-8")))
                    self.json({"species": [
                        {k: item[k] for k in ("speciesId", "label", "page")}
                        for item in index["species"]
                    ]})
                elif url.path == "/api/species" and set(params) <= {"species"}:
                    from .species_catalog import catalog as species_catalog
                    self.json(species_catalog(ROOT, params.get("species")))
                elif url.path == "/api/catalog" and not params:
                    self.json([{"key": k, "label": SLOTS[k], "options": list(v), "preferred": list(defaults[k]),
                                "validated": [key for key in v if (k, key) in approved]} for k, v in active.items()])
                elif url.path == "/api/context" and not params:
                    self.json({"pilosity": list(inventory(ROOT)["pilosity"]), "scars": list(scar_options(ROOT)), "validated": approved_context(ROOT)})
                elif url.path == "/api/colors" and not params:
                    self.json([{"id": k, "label": v[0], "rgb": v[1]} for k,v in hair_palettes().items()])
                elif url.path == "/api/random" and "count" in params and set(params) <= {"count", "validated", "colors", "sync", "pilosity", "scars", *lab_equipment.KEYS}:
                    pool = preferred(active, approved, params.get("validated") == "1")
                    if any(not v for v in pool.values()):
                        raise ValueError("Catalogue valide incomplet : utiliser le mode exploratoire")
                    rows = batch(pool, int(params["count"]))
                    if params.get("colors") == "1":
                        colors = list(hair_palettes())
                        for row in rows:
                            row["hair_color"] = random.choice(colors)
                            row["brow_color"] = row["hair_color"] if params.get("sync") == "1" else random.choice(colors)
                    contextual = approved_context(ROOT) if params.get("validated") == "1" else {"pilosity": list(inventory(ROOT)["pilosity"]), "scars": list(scar_options(ROOT))}
                    for row in rows:
                        if params.get("pilosity") == "1":
                            row["pilosity"] = random.choice(["", *contextual["pilosity"]])
                            row["beard_color"] = (row.get("hair_color", "") if params.get("sync") == "1"
                                                  else random.choice(list(hair_palettes()))) if params.get("colors") == "1" else ""
                        if params.get("scars") == "1":
                            row["scar"] = random.choice(["", *contextual["scars"]])
                    if any(key in params for key in lab_equipment.KEYS):
                        equipment = lab_equipment.selection(ROOT, params)
                        for row in rows:
                            row.update(equipment)
                    self.json(rows)
                elif url.path == "/api/render":
                    image = render(params, active)
                    output = io.BytesIO()
                    image.save(output, format="PNG")
                    self.send_bytes(200, "image/png", output.getvalue())
                else:
                    self.json({"error": "Route inconnue"}, 404)
            except ImportError as exc:
                self.json({"error": f"Dépendance Python manquante ou incompatible : {exc}. Relancer Test-BB-Portrait-Lab.bat après mise à jour."}, 503)
            except (ValueError, KeyError, OSError) as exc:
                self.json({"error": str(exc)}, 400)
    return Handler

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=3017)
    parser.add_argument("--open", action="store_true")
    args = parser.parse_args()
    with HTTPServer(("127.0.0.1", args.port), handler()) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"BB Portrait Lab : {url}", flush=True)
        if args.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
