"""Qualification ciblée réelle, peau originale, sans homologation artistique implicite."""
import hashlib, json, io, random
from pathlib import Path
from PIL import Image, ImageChops
from .portrait_lab import ROOT, BASE, ASSETS, catalog, render, hair_palettes, handler
from .lab_context import inventory, scar_options
from .lab_catalog import approvals, preferred
from http.server import HTTPServer
from threading import Thread
from urllib.request import urlopen
from urllib.parse import urlencode

def run(output):
    entries=catalog()
    pool=preferred(entries,approvals(ROOT,entries),True)
    mouths=list(pool["mouths"])
    models=list(inventory(ROOT)["pilosity"])
    colors=list(hair_palettes())
    scars=list(scar_options(ROOT))
    assert (len(mouths),len(models),len(colors),len(scars))==(10,13,12,48)
    fixed=dict(eyes="E02",eyebrows="S02",noses="N02",mouths="B07-v3",tattoo="",hair="")
    output.mkdir(parents=True,exist_ok=False)
    rows=[]
    failures=[]
    def checked_case(choice,kind):
        im=render(choice,entries)
        assert im.mode=="RGBA" and im.size==(512,512)
        if kind in ("pilosity-mouth","pilosity-color","p06-b04-color"):
            witness=render(dict(choice,pilosity=""),entries)
            assert im.tobytes()!=witness.tobytes(),choice
            with Image.open(entries["mouths"][choice["mouths"]]) as m, Image.open(ASSETS/"masks/noses/candidates/lot1-v3/N02-protection.png") as n:
                protected=ImageChops.lighter(m.getchannel("A"),n).point([0]+[255]*255)
                assert all(not ImageChops.multiply(d,protected).getbbox() for d in ImageChops.difference(im,witness).split()),choice
        if kind=="scar":
            assert im.tobytes()!=render(dict(choice,scar=""),entries).tobytes(),choice
        name=f"{len(rows)+1:03}-{kind}.png"
        im.save(output/name)
        rows.append(dict(kind=kind,selection=choice,file=name,sha256=hashlib.sha256((output/name).read_bytes()).hexdigest()))
    def case(choice,kind):
        try:
            checked_case(choice,kind)
        except (ValueError, AssertionError, OSError) as exc:
            failures.append(dict(kind=kind,selection=choice,error=str(exc)))
            print('BLOCKED',json.dumps(failures[-1]),flush=True)
    for model in models:
        for mouth in mouths:
            case(dict(fixed,pilosity=model,mouths=mouth),"pilosity-mouth")
        for color in colors:
            case(dict(fixed,pilosity=model,beard_color=color),"pilosity-color")
    for color in colors:
        case(dict(fixed,pilosity="P06-v2",mouths="B04",beard_color=color),"p06-b04-color")
    for scar in scars:
        case(dict(fixed,scar=scar),"scar")
    server=HTTPServer(("127.0.0.1",0),handler())
    worker=Thread(target=server.serve_forever,daemon=True);worker.start()
    try:
        url=f"http://127.0.0.1:{server.server_port}"
        def request(path):
            with urlopen(url+path,timeout=60) as response:
                return response.read()
        ui=request("/").decode()
        for token in ('id="pilosity"','id="scar"','id="beardColor"','id="randomPilosity"','id="randomScars"'):
            assert token in ui
        ctx=json.loads(request("/api/context"))
        assert len(ctx["pilosity"])==13 and len(ctx["scars"])==48
        random.seed(41)
        for sync in (0,1):
            configurations=json.loads(request(f"/api/random?count=12&colors=1&sync={sync}&pilosity=1&scars=1"))
            assert len(configurations)==12
            for choice in configurations:
                if sync:
                    assert choice["hair_color"]==choice["brow_color"]==choice["beard_color"]
                kind="random-sync" if sync else "random-independent"
                try:
                    blob=request("/api/render?"+urlencode(choice))
                    with Image.open(io.BytesIO(blob)) as im:
                        assert im.size==(512,512)
                except (OSError,ValueError,AssertionError) as exc:
                    failures.append(dict(kind=kind,selection=choice,error=str(exc)))
                    continue
                case(choice,kind)
        strict=json.loads(request("/api/random?count=3&validated=1&pilosity=1&scars=1"))
        assert len(ctx["validated"]["pilosity"])==13 and len(ctx["validated"]["scars"])==48
        assert all(x["pilosity"] in ["",*ctx["validated"]["pilosity"]] and x["scar"] in ["",*ctx["validated"]["scars"]] for x in strict)
        for choice in strict:
            with Image.open(io.BytesIO(request("/api/render?"+urlencode(choice)))) as im:
                assert im.size==(512,512)
    finally:
        server.shutdown();worker.join();server.server_close()
    # Compare RGB explicitly: RGBA getbbox can hide RGB-only differences.
    for model in models:
        for mouth,kind in [("B07-v3","pilosity-color")]+([("B04","p06-b04-color")] if model=="P06-v2" else []):
            selection=dict(fixed,pilosity=model,mouths=mouth)
            original=render(selection,entries).convert("RGB")
            group=[r for r in rows if r["kind"]==kind and r["selection"].get("pilosity")==model]
            unique=set()
            for row in group:
                with Image.open(output/row["file"]) as img:
                    rgb=img.convert("RGB")
                    changed=ImageChops.difference(original,rgb).getbbox()
                    row["color_changed_bbox"]=changed
                    unique.add(hashlib.sha256(rgb.tobytes()).hexdigest())
                    if not changed:
                        failures.append(dict(kind="ineffective-color",selection=row["selection"],error="No RGB change versus original"))
            if len(unique)!=12:
                failures.append(dict(kind="palette-distinctness",selection=selection,error=f"{len(unique)} distinct RGB renders instead of 12"))
    (output/"audit.json").write_text(json.dumps({"status":"blocked" if failures else "technical_candidate","skin":"original","cases":rows,"failures":failures},indent=2),encoding="utf-8")
    print(f"Rendered {len(rows)} real portraits; {len(failures)} blocked cases")
    if failures:
        raise SystemExit(1)
if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",type=Path,required=True)
    run(parser.parse_args().output)
