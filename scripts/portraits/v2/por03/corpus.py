import json
from pathlib import Path
from ..por02.generator import Generator
from ..por01.test_contract import ContractTests
from ..por01.engine_revision import engine_identity

def main():
    root=Path.cwd()
    g=Generator(root)
    converter=ContractTests()
    converter.catalogue,converter.manifest=g.catalogue,g.manifest
    rows=json.loads((root/"docs/architecture/pl07-3/preuves/original/r3-corpus.json").read_text(encoding="utf-8"))
    assert len(rows)==200
    historic=[]
    for n,species,native in rows:
        c=converter.convert(species,native)
        c["provenance"].update(engine_identity(g.manifest))
        historic.append(c)
    generated=[]
    for species in ("human","orc","elf","dwarf"):
        for i in range(250):
            r=g.generate(species,"male",mode="qualification",seed=f"por03-{species}-{i}")
            assert r["ok"],r
            generated.append(r["config"])
    print(json.dumps({"generated":generated,"historic":historic}))

if __name__=="__main__":
    main()
