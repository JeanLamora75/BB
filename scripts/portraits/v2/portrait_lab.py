"""Local exploratory portrait lab; never publishes or certifies candidates."""
import argparse
import io
import json
import random
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from PIL import Image
from .compositor import compose

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "assets/portraits/species/human/male"
BASE = ASSETS / "base/human-male-base-original.png"
UI = ROOT / "tools/portrait-lab/index.html"
SLOTS = {"eyes": "Yeux", "eyebrows": "Sourcils", "noses": "Nez",
         "mouths": "Bouche", "tattoo": "Tatouage", "hair": "Cheveux"}

def catalog(assets=ASSETS):
    result = {}
    for slot in SLOTS:
        if slot == "tattoo":
            paths = (assets / "parts/markings/tattoos/candidates").glob("T*/T*-layer.png")
        else:
            paths = (assets / "parts" / slot).glob("*-layer.png")
        result[slot] = {p.stem.removesuffix("-layer") if slot != "tattoo" else p.parent.name: p
                        for p in sorted(paths) if p.is_file()}
        if slot in ("tattoo", "hair"):
            result[slot] = {"": None, **result[slot]}
        if not result[slot]:
            raise ValueError(f"Catalogue vide : {slot}")
    return result

def render(selection, entries, base_path=BASE):
    if set(selection) != set(entries):
        raise ValueError("Selection incomplete ou inconnue")
    with Image.open(base_path) as source:
        if source.format != "PNG" or source.mode != "RGBA" or source.width != source.height:
            raise ValueError("Gabarit PNG RGBA carre requis")
        result = source.resize((512, 512), Image.Resampling.LANCZOS)
    for slot in SLOTS:
        key = selection[slot]
        if key not in entries[slot]:
            raise ValueError(f"Asset inconnu : {slot}")
        path = entries[slot][key]
        if path is None:
            continue
        with Image.open(path) as layer:
            if layer.format != "PNG" or layer.mode != "RGBA" or layer.size != (512, 512):
                raise ValueError(f"Calque incompatible : {path.name}")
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

def handler(entries):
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
                url = urlsplit(self.path)
                query = parse_qs(url.query, keep_blank_values=True, strict_parsing=True)
                if any(len(v) != 1 for v in query.values()):
                    raise ValueError("Parametre repete")
                params = {k: v[0] for k, v in query.items()}
                if url.path == "/" and not params:
                    self.send_bytes(200, "text/html; charset=utf-8", UI.read_bytes())
                elif url.path == "/api/catalog" and not params:
                    self.json([{"key": k, "label": SLOTS[k], "options": list(v)} for k, v in entries.items()])
                elif url.path == "/api/random" and set(params) == {"count"}:
                    self.json(batch(entries, int(params["count"])))
                elif url.path == "/api/render":
                    image = render(params, entries)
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
    entries = catalog()
    with HTTPServer(("127.0.0.1", args.port), handler(entries)) as server:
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
