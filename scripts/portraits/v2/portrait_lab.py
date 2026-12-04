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
from .palette import recolor
from . import lab_skin
from .lab_context import inventory, pilosity_layers, safe_pilosity, scar_options, apply_scar
from .lab_catalog import discover, approvals, preferred, identity

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "assets/portraits/species/human/male"
BASE = ASSETS / "base/human-male-base-original.png"
UI = ROOT / "tools/portrait-lab/index.html"
SLOTS = {"eyes": "Yeux", "eyebrows": "Sourcils", "noses": "Nez",
         "mouths": "Bouche", "tattoo": "Tatouage", "hair": "Cheveux"}

def catalog(assets=ASSETS):
    return discover(assets)

def hair_palettes():
    data = json.loads((ROOT / "assets/portraits/palettes/hair.json").read_text(encoding="utf-8"))
    return {p["id"]: (p["labelFr"], tuple(bytes.fromhex(p["colors"]["hair-base"].lstrip("#"))))
            for p in data["hairPalettes"]}

def tint_hair(layer, path, slot, palette_id):
    if not palette_id:
        return layer
    palettes = hair_palettes()
    if palette_id not in palettes:
        raise ValueError("Palette de pilosite inconnue")
    mask_path = ASSETS / "masks" / slot / "color-candidates" / path.name.replace("-layer", "-color-mask")
    with Image.open(mask_path) as source:
        if source.size != layer.size or source.mode != "L":
            raise ValueError(f"Masque chromatique incompatible : {path.name} ({source.mode}, {source.size})")
        # Candidate masks may encode binary support on partially opaque edges.
        # Intersect with the actual alpha, never extend the declared support.
        mask = ImageChops.darker(source, layer.getchannel("A"))
        if not mask.getbbox():
            raise ValueError(f"Masque chromatique vide : {path.name}")
        return recolor(layer, {"hair": mask}, {"hair": palettes[palette_id][1]}, ("hair",))

def render(selection, entries, base_path=BASE):
    selection = dict(selection)
    skin_color = selection.pop("skin_color", "")
    pilosity = selection.pop("pilosity", "")
    scar = selection.pop("scar", "")
    beard_color = selection.pop("beard_color", "")
    hair_color = selection.pop("hair_color", "")
    brow_color = selection.pop("brow_color", hair_color)
    if any(v and v not in hair_palettes() for v in (hair_color, brow_color, beard_color)):
        raise ValueError("Palette de pilosite inconnue")
    if set(selection) != set(entries):
        raise ValueError("Selection incomplete ou inconnue")
    with Image.open(base_path) as source:
        if source.format != "PNG" or source.mode != "RGBA" or source.width != source.height:
            raise ValueError("Gabarit PNG RGBA carre requis")
        result = source.resize((512, 512), Image.Resampling.LANCZOS)
    result = lab_skin.tint(ROOT, base_path, result, skin_color)
    for slot in SLOTS:
        if slot == "tattoo" and scar:
            result = apply_scar(ROOT, result, scar)
        if slot == "hair" and pilosity:
            mouth_path = entries["mouths"][selection["mouths"]]
            nose_path = ASSETS / "masks/noses/candidates/lot1-v3" / (selection["noses"] + "-protection.png")
            rgb = hair_palettes()[beard_color][1] if beard_color else None
            layers = pilosity_layers(ROOT, pilosity, mouth_path, rgb)
            with Image.open(mouth_path) as mouth, Image.open(nose_path) as nose:
                result = safe_pilosity(result, mouth, nose, layers)
        key = selection[slot]
        if key not in entries[slot]:
            raise ValueError(f"Asset inconnu : {slot}")
        path = entries[slot][key]
        if path is None:
            continue
        with Image.open(path) as layer:
            if layer.format != "PNG" or layer.mode != "RGBA" or layer.size != (512, 512):
                raise ValueError(f"Calque incompatible : {path.name}")
            if skin_color and slot in ("eyes", "noses", "mouths"):
                layer = lab_skin.tint_feature(ROOT, layer, slot, skin_color)
            if slot in ("hair", "eyebrows"):
                color = hair_color if slot == "hair" else brow_color
                layer = tint_hair(layer, path, slot, color)
            # Exploratory alpha footprint only; not an independently authorized support mask.
            support = layer.getchannel("A")
            if slot == "tattoo":
                mask = path.parents[5] / "masks/markings/tattoos/candidates" / path.parent.name / path.name.replace("-layer", "-alpha")
                with Image.open(mask) as declared:
                    if declared.mode != "L" or declared.size != (512, 512):
                        raise ValueError("Masque tatouage incompatible")
                    support = declared.copy()
            _, result = compose(result, [layer], support, "skin-overlay" if slot == "tattoo" else "standard-overlay")
    return result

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
            try:
                active = catalog() if entries is None else entries
                approved = approvals(ROOT, active) if entries is None else set()
                defaults = preferred(active, approved)
                url = urlsplit(self.path)
                query = parse_qs(url.query, keep_blank_values=True, strict_parsing=True)
                if any(len(v) != 1 for v in query.values()):
                    raise ValueError("Parametre repete")
                params = {k: v[0] for k, v in query.items()}
                if url.path == "/" and not params:
                    self.send_bytes(200, "text/html; charset=utf-8", UI.read_bytes())
                elif url.path == "/api/catalog" and not params:
                    self.json([{"key": k, "label": SLOTS[k], "options": list(v), "preferred": list(defaults[k]),
                                "validated": [key for key in v if (k, key) in approved]} for k, v in active.items()])
                elif url.path == "/api/context" and not params:
                    self.json({"pilosity": list(inventory(ROOT)["pilosity"]), "scars": list(scar_options(ROOT))})
                elif url.path == "/api/skin-colors" and not params:
                    self.json([{"id": k, "label": v[0], "rgb": v[1]} for k,v in lab_skin.palettes(ROOT).items()])
                elif url.path == "/api/colors" and not params:
                    self.json([{"id": k, "label": v[0], "rgb": v[1]} for k,v in hair_palettes().items()])
                elif url.path == "/api/random" and "count" in params and set(params) <= {"count", "validated", "colors", "sync", "pilosity", "scars", "skin"}:
                    pool = preferred(active, approved, params.get("validated") == "1")
                    if any(not v for v in pool.values()):
                        raise ValueError("Catalogue valide incomplet : utiliser le mode exploratoire")
                    rows = batch(pool, int(params["count"]))
                    if params.get("colors") == "1":
                        colors = list(hair_palettes())
                        for row in rows:
                            row["hair_color"] = random.choice(colors)
                            row["brow_color"] = row["hair_color"] if params.get("sync") == "1" else random.choice(colors)
                    # Contextual variants are exploratory even when the source model was artistically validated.
                    if params.get("validated") != "1":
                        for row in rows:
                            if params.get("skin") == "1":
                                row["skin_color"] = random.choice(list(lab_skin.palettes(ROOT)))
                            if params.get("pilosity") == "1":
                                row["pilosity"] = random.choice(["", *inventory(ROOT)["pilosity"]])
                                row["beard_color"] = (row.get("hair_color", "") if params.get("sync") == "1"
                                                      else random.choice(list(hair_palettes()))) if params.get("colors") == "1" else ""
                            if params.get("scars") == "1":
                                row["scar"] = random.choice(["", *scar_options(ROOT)])
                    self.json(rows)
                elif url.path == "/api/render":
                    image = render(params, active)
                    output = io.BytesIO()
                    image.save(output, format="PNG")
                    self.send_bytes(200, "image/png", output.getvalue())
                else:
                    self.json({"error": "Route inconnue"}, 404)
            except (ValueError, KeyError, OSError) as exc:
                self.json({"error": str(exc)}, 400)
    return Handler

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=3017)
    parser.add_argument("--open", action="store_true")
    args = parser.parse_args()
    catalog()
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
