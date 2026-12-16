"""Deterministic native profile, separate from acceptance latency measurements."""
import cProfile
import json
import pstats
from pathlib import Path
from .composer import Composer
from ..por02.generator import Generator

def main():
    root=Path.cwd()
    g=Generator(root)
    c=Composer(root)
    report={}
    for species in ("human","orc","elf","dwarf"):
        configs=[]
        for i in range(32):
            result=g.generate(species,"male",mode="qualification",seed=f"por03-profile-{species}-{i}")
            if not result["ok"]:
                raise RuntimeError(result)
            configs.append({"config":result["config"],"mode":"qualification"})
        c.compose(configs[0])
        profiler=cProfile.Profile()
        profiler.enable()
        for request in configs:
            c.compose(request)
        profiler.disable()
        stats=pstats.Stats(profiler)
        rows=[]
        for key,val in sorted(stats.stats.items(),key=lambda item:item[1][3],reverse=True)[:80]:
            file,line,name=key
            primitive,calls,own,total,_=val
            rows.append(dict(file=file,line=line,name=name,calls=calls,ownSeconds=own,cumulativeSeconds=total))
        report[species]={"count":len(configs),"totalSeconds":stats.total_tt,"functions":rows}
        print(species,json.dumps(report[species],ensure_ascii=True),flush=True)
    target=root/"por03-results"
    target.mkdir(exist_ok=True)
    (target/"native-profile.json").write_text(json.dumps(report,indent=2),encoding="utf-8")

if __name__=="__main__":
    main()
