"""Targeted EXT-Q02/Q03: route, deterministic selection and actual native composition."""
import base64
import io
import json
from pathlib import Path
import sys
from copy import deepcopy
ROOT=Path.cwd()
sys.path.insert(0,str(ROOT))
from PIL import Image
from scripts.portraits.v2.por02.studio_generation import generator_for_identity, ACTIVE_HUMAN_MALE
from scripts.portraits.v2.por02.generator import CAT
from scripts.portraits.v2.por03.composer import Composer, Rejected
from scripts.portraits.v2.por01.bundle import digest
REFS={"orc":"658ba2e1d96f5e74b43437434c8888b0fa8f08026156622df00bb3fef07a9007","elf":"3261f6e7773a92f5f3618f2572d388f38cd79da9a7ff56644086a55f23dad3e7","dwarf":"9e78e1c0cb2f45734fb2b6b4f2d1766ae9582ea97ec7f2fbc02e1110c380f866"}
def main():
    c=Composer(ROOT)
    for race,sha in REFS.items():
        g=generator_for_identity(ROOT,race,"male","production")
        assert g.provenance["catalogueSha256"]==sha
        assert generator_for_identity(ROOT,race,"male","qualification").provenance["catalogueSha256"]==CAT
        female=generator_for_identity(ROOT,race,"female","production")
        assert female.generate(race,"female")["diagnostics"][0]["code"]=="CATALOGUE_UNAVAILABLE"
        for i in range(3):
            seed=f"ext-dev02-{race}-{i}"
            result=g.generate(race,"male",seed=seed)
            assert result["ok"],result
            assert result==g.generate(race,"male",seed=seed)
            cfg=result["config"]
            assert cfg["identity"]["speciesId"]==race and cfg["identity"]["gender"]=="male"
            output=c.compose({"config":cfg,"mode":"production","context":{}})
            raw=base64.b64decode(output["png"],validate=True)
            with Image.open(io.BytesIO(raw)) as im:
                im.load()
                assert im.format=="PNG" and im.size==(512,512) and im.mode=="RGBA" and im.getchannel("A").getbbox()
                assert digest(im.tobytes())==output["metrics"]["pixelSha256"]
            assert digest(raw)==output["metrics"]["pngSha256"]
            bad=deepcopy(cfg)
            key=next(k for k,v in bad["components"].items() if v is not None)
            bad["components"][key]["id"]="invalid-reference"
            try:
                c.prepare(bad,"production")
                raise AssertionError("invalid reference accepted")
            except Rejected:
                pass
            print(json.dumps({"race":race,"seed":seed,"pngSha256":output["metrics"]["pngSha256"],"pixelSha256":output["metrics"]["pixelSha256"]}))
    human=generator_for_identity(ROOT,"human","male","production")
    assert human.provenance["catalogueSha256"]==ACTIVE_HUMAN_MALE
    assert len(human.catalogue["species"][0]["compatibility"]["selections"])==860
    assert generator_for_identity(ROOT,"human","female","production").generate("human","female")["diagnostics"][0]["code"]=="CATALOGUE_UNAVAILABLE"
    print("EXT-Q02 PASS; EXT-Q03 native composition PASS (9 masters)")
if __name__=="__main__":
    main()
