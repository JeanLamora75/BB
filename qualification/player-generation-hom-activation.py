"""Activation checks of the authorised evidence pool, no rendering or SQL."""
from copy import deepcopy
from pathlib import Path
import json
import subprocess
import sys
ROOT=Path.cwd()
sys.path.insert(0,str(ROOT))

from scripts.portraits.v2.por02.studio_generation import generator_for_identity, ACTIVE_HUMAN_MALE
from scripts.portraits.v2.por02.generator import CAT, MAN, Generator
from scripts.portraits.v2.por01.compatibility import config_parts, approved, KEYS
from scripts.portraits.v2.por01.bundle import canonical, digest
from scripts.portraits.v2.por03.composer import Composer, Rejected, native_selection

CANDIDATE="2d328c856824112485e7080d79acf7a38c29066fe373f3ccaacb0e822087e42f"

def write(config, normalize=False):
    request={"current":{"race_id":"human","gender":"male","portrait_config":config,"portrait_path":None},"permanentPaths":[],"normalize":normalize}
    p=subprocess.run([sys.executable,"-m","scripts.portraits.v2.por01.write_validation"],input=json.dumps(request),text=True,capture_output=True,check=True)
    return json.loads(p.stdout)

def main():
    g=generator_for_identity(ROOT,"human","male","production")
    candidate=Generator(ROOT,CANDIDATE,MAN)
    expected=deepcopy(candidate.catalogue)
    expected["catalogueVersion"]="3-human-male-evidence-homologated"
    expected["species"][0]["status"]="homologated"
    assert g.catalogue==expected and digest(canonical(expected))==ACTIVE_HUMAN_MALE
    row=g.catalogue["species"][0]
    assert len(row["compatibility"]["selections"])==860
    assert sum(len(s["options"]) for s in row["slots"].values())==125
    for race in ("human","orc","elf","dwarf"):
        for gender in ("male","female"):
            if (race,gender)==("human","male"):
                continue
            other=generator_for_identity(ROOT,race,gender,"production")
            assert other.provenance["catalogueSha256"]==CAT
            result=other.generate(race,gender,mode="production")
            assert not result["ok"] and result["diagnostics"][0]["code"]==("NOT_HOMOLOGATED" if gender=="male" else "CATALOGUE_UNAVAILABLE"),result
    historical=generator_for_identity(ROOT,"human","male","qualification")
    assert historical.provenance["catalogueSha256"]==CAT
    old=candidate.generate("human","male",mode="qualification",seed="previous-candidate")
    assert old["ok"]
    assert any(e["code"]=="NOT_HOMOLOGATED" for e in write(old["config"])["errors"])
    result=g.generate("human","male",mode="production",seed="activation")
    assert result["ok"] and result==g.generate("human","male",mode="production",seed="activation")
    cfg=result["config"]
    assert cfg["generation"]["mode"]=="production" and approved(cfg,row)
    c=Composer(ROOT)
    assert c.prepare(cfg,"production")["status"]=="homologated"
    # Select a demonstrated independently coloured hair row. Never insert an implicit brow palette.
    entry=next(e for e in row["compatibility"]["selections"] if e[0][KEYS.index("hair_color")] and not e[0][KEYS.index("brow_color")])
    exact=deepcopy(cfg)
    exact["components"],exact["palettes"],exact["markings"]=config_parts(row,entry)
    assert native_selection(exact,c.prepare(exact,"production"))["brow_color"]==""
    for normalize in (False,True):
        validated=write(exact,normalize)
        assert not validated["errors"] and validated["config"]==exact,validated
    bad_mode=deepcopy(exact)
    bad_mode["generation"]["mode"]="qualification"
    assert any(e["code"]=="PRODUCTION_MODE_REQUIRED" for e in write(bad_mode)["errors"])
    mutant=deepcopy(exact)
    for o in row["slots"]["eyes"]["options"]:
        mutant["components"]["eyes"]={k:o[k] for k in ("id","revision")}
        if not approved(mutant,row):
            break
    assert not approved(mutant,row)
    assert any(e["code"]=="UNPROVEN_GRAPHIC_COMBINATION" for e in write(mutant)["errors"])
    try:
        c.prepare(mutant,"production")
        raise AssertionError("unapproved composition prepared")
    except Rejected as e:
        assert any(d["code"]=="UNPROVEN_GRAPHIC_COMBINATION" for d in e.diagnostics)
    print("HOM-ACT-P01 archive status-only scope: 860/125")
    print("HOM-ACT-P02 exact production route; seven non-target identities blocked; historical qualification unchanged")
    print("HOM-ACT-P03 positive production config and native prepare; write exact with or without normalization")
    print("HOM-ACT-P04 candidate write, qualification-mode write, unproven composition/write rejected; rendered=false")

if __name__=="__main__":
    main()
