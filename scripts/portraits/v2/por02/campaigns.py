"""POR02 statistical qualification; no renderer, no database."""
import json
from time import perf_counter
from collections import Counter
from pathlib import Path
from math import sqrt
from copy import deepcopy
from .generator import Generator, DEFAULT_POLICY, morphology
from ..por01.validation import validate_player
from ..por01.graphics import validate_graphics

SPECIES=("human","orc","elf","dwarf")
def run(root):
    start=perf_counter()
    g=Generator(root)
    timings={"initializationSeconds":perf_counter()-start,"Q1":{},"Q2":{},"Q3":{}}
    print(f'Initialization: {timings["initializationSeconds"]:.3f}s',flush=True)
    report={"policy":DEFAULT_POLICY,"Q1":{},"Q2":{},"Q3":{},"limits":[],"performance":timings}
    def generate(species,seed,**kw):
        r=g.generate(species,"male",mode="qualification",seed=str(seed),**kw)
        assert r["ok"],r
        return r
    for species in SPECIES:
        phase=perf_counter()
        for i in range(1000):
            r=generate(species,f"q1:{species}:{i}")
            c=r["config"]
            assert not validate_player({"race_id":species,"gender":"male","portrait_config":c},permanent_paths=set())
            assert not validate_graphics(c,g.catalogue,g.manifest,root,production=False,verify_resources=False)
        timings["Q1"][species]=perf_counter()-phase
        print(f"Q1 {species}: 1000/1000 in {timings['Q1'][species]:.3f}s",flush=True)
        report["Q1"][species]={"valid":1000,"incompatible":0}
        phase=perf_counter()
        counts=Counter()
        for i in range(10000):
            c=generate(species,f"q2:{species}:{i}")["config"]
            if (i+1)%1000==0:print(f"Q2 {species}: {i+1}/10000 in {perf_counter()-phase:.3f}s",flush=True)
            counts["template:"+c["template"]["id"]]+=1
            for key,ref in c["components"].items(): counts[f"component:{key}:"+(ref["id"] if ref else "NONE")]+=1
            for key,ref in c["palettes"].items(): counts[f"palette:{key}:{ref['id']}"]+=1
            for key,refs in c["markings"].items():
                counts["mark:"+key+":"+(refs[0]["id"] if refs else "NONE")]+=1
        row=next(r for r in g.catalogue["species"] if r["speciesId"]==species and r["gender"]=="male")
        checks=[]
        def check(label, observed, n, probability):
            expected=n*probability
            tolerance=max(1,5*sqrt(n*probability*(1-probability)))
            ok=abs(observed-expected)<=tolerance
            checks.append({"label":label,"observed":observed,"n":n,"expected":expected,"tolerance":tolerance,"ok":ok})
        for key,slot in row["slots"].items():
            if key in ("scar","tattoo"):
                k="mark:"+("scars" if key=="scar" else "tattoos")+":"
                present=10000-counts[k+"NONE"]
                p=DEFAULT_POLICY[key] if slot["options"] else 0
            else:
                k="component:"+key+":"
                present=10000-counts[k+"NONE"]
                p=DEFAULT_POLICY["defaultOptional"] if slot["optional"] else 1
            check(key+":presence",present,10000,p)
            for option in slot["options"]:
                check(key+":"+option["id"],counts[k+option["id"]],present,1/len(slot["options"]))
        for role,family in (("skin","skins"),("iris_color","iris"),("hair_color","hair"),("brow_color","hair"),("beard_color","hair")):
            options=row["palettes"][family]
            n=sum(counts[f"palette:{role}:{o['id']}"] for o in options)
            for o in options: check(role+":"+o["id"],counts[f"palette:{role}:{o['id']}"],n,1/len(options))
        report["Q2"][species]={"n":10000,"counts":dict(counts),"checks":checks,"passed":all(c["ok"] for c in checks)}
        timings["Q2"][species]=perf_counter()-phase
    before=after=retries=0
    by_species={}
    for species in SPECIES:
        phase=perf_counter()
        b=a=t=0
        for team_id in range(250):
            plain=set(); differentiated=[]
            for j in range(12):
                seed=f"q3:{species}:{team_id}:{j}"
                c=generate(species,seed)["config"]
                k=morphology(c); b+=k in plain; plain.add(k)
                r=generate(species,seed,team=differentiated)
                a+=r["duplicate"];t+=r["attempts"]-1
                assert r["attempts"]<=DEFAULT_POLICY["maxRetries"]+1
                differentiated.append(r["config"])
            if (team_id+1)%50==0:print(f"Q3 {species}: {team_id+1}/250 teams in {perf_counter()-phase:.3f}s",flush=True)
        timings["Q3"][species]=perf_counter()-phase
        before+=b;after+=a;retries+=t
        by_species[species]={"teams":250,"players":3000,"duplicatesBefore":b,"duplicatesAfter":a,"retries":t}
    report["Q3"]={"teams":1000,"players":12000,"duplicatesBefore":before,"duplicatesAfter":after,"retries":retries,"bySpecies":by_species}
    # Saturation at zero retries: same seed and known duplicate.
    p=deepcopy(DEFAULT_POLICY);p["maxRetries"]=0
    c=generate("orc","saturation",policy=p)["config"]
    r=generate("orc","saturation",policy=p,team=[c])
    assert r["duplicate"] and r["attempts"]==1
    report["limits"].append("bounded duplicate acceptance")
    timings["totalSeconds"]=perf_counter()-start
    print("Performance:",json.dumps(timings),flush=True)
    return report

if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    args=parser.parse_args()
    report=run(Path.cwd())
    args.output.write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
    print(json.dumps({"Q1":report["Q1"],"Q2":{k:v["passed"] for k,v in report["Q2"].items()},"Q3":report["Q3"]},indent=2))
    if not all(v["passed"] for v in report["Q2"].values()):raise SystemExit(1)
