"""HOM-T01–04 exact selection gate; reads archives, never renders or writes players."""
from copy import deepcopy
from pathlib import Path
import json
import subprocess
import sys

ROOT=Path.cwd()
sys.path.insert(0,str(ROOT))
from scripts.portraits.v2.por02.generator import Generator
from scripts.portraits.v2.por01.compatibility import KEYS, config_parts, approved, selection_key
from scripts.portraits.v2.por01.graphics import PreparedGraphics
from scripts.portraits.v2.por01.bundle import canonical, digest
from scripts.portraits.v2.por03.composer import Composer, Rejected, native_selection

CAT="2d328c856824112485e7080d79acf7a38c29066fe373f3ccaacb0e822087e42f"
MAN="cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6"

def main():
    g=Generator(ROOT,CAT,MAN)
    row=g.catalogue["species"][0]
    assert row["status"]=="candidate"
    entries=row["compatibility"]["selections"]
    assert len(entries)==len({tuple(e[0]) for e in entries})==860
    assert {source:sum(e[1]==source for e in entries) for source in ("r2","context","chromatic")}=={"r2":250,"context":178,"chromatic":432}
    for key,slot in row["slots"].items():
        assert {e[0][KEYS.index(key)] for e in entries}-{""}=={o["nativeId"] for o in slot["options"]}
    for key in ("hair_color","brow_color","beard_color"):
        assert {e[0][KEYS.index(key)] for e in entries}-{""}=={p["id"] for p in row["palettes"]["hair"]}
    assert sum(len(s["options"]) for s in row["slots"].values())==125
    sample=g.generate("human","male",mode="qualification",seed="HOM-T04")
    assert sample["ok"],sample
    assert sample==g.generate("human","male",mode="qualification",seed="HOM-T04")
    assert g.generate("human","male",mode="production")["diagnostics"][0]["code"]=="NOT_HOMOLOGATED"
    assert g.generate("human","female",mode="qualification")["diagnostics"][0]["code"]=="CATALOGUE_UNAVAILABLE"
    composer=Composer(ROOT)
    base=sample["config"]
    for entry in entries:
        cfg=deepcopy(base)
        cfg["components"],cfg["palettes"],cfg["markings"]=config_parts(row,entry)
        assert approved(cfg,row) and selection_key(cfg,row)==tuple(entry[0])
        actual=native_selection(cfg,composer.prepare(cfg,"qualification"))
        assert tuple(actual[k] for k in KEYS)==tuple(entry[0]),(actual,entry)
    print("HOM-T01-T03: 860 exact configurations, 125 references, 36 palette-role pairs, no rendering")
    cfg=deepcopy(base)
    mutant=None
    for entry in entries:
        cfg["components"],cfg["palettes"],cfg["markings"]=config_parts(row,entry)
        original=cfg["components"]["eyes"]
        for o in row["slots"]["eyes"]["options"]:
            cfg["components"]["eyes"]={k:o[k] for k in ("id","revision")}
            if not approved(cfg,row):
                mutant=deepcopy(cfg)
                break
        cfg["components"]["eyes"]=original
        if mutant: break
    assert mutant
    try:
        composer.prepare(mutant,"qualification")
        raise AssertionError("unproven selection accepted")
    except Rejected as e:
        assert any(d["code"]=="UNPROVEN_GRAPHIC_COMBINATION" for d in e.diagnostics),e.diagnostics
    # In-memory negative unit fixture, not a production archive or an activation:
    # demonstrate that production validation reaches the same gate after status eligibility.
    fixture=deepcopy(g.catalogue)
    fixture["species"][0]["status"]="homologated"
    m=deepcopy(mutant)
    m["provenance"]["catalogueSha256"]=digest(canonical(fixture))
    errors=PreparedGraphics(fixture,g.manifest,ROOT).validate(m,production=True,verify_resources=False)
    assert any(e["code"]=="UNPROVEN_GRAPHIC_COMBINATION" for e in errors),errors
    generated=deepcopy(base)
    generated["generation"]["mode"]="production"
    request={"current":{"race_id":"human","gender":"male","portrait_config":generated,"portrait_path":None},"permanentPaths":[],"normalize":False}
    result=subprocess.run([sys.executable,"-m","scripts.portraits.v2.por01.write_validation"],input=json.dumps(request),text=True,capture_output=True,check=True)
    assert any(e["code"]=="NOT_HOMOLOGATED" for e in json.loads(result.stdout)["errors"])
    print("HOM-T04: deterministic evidence selection, unproven combination rejected, candidate production/write refused")
    print("activation=BLOCKED; rendered=false")

if __name__=="__main__":
    main()
