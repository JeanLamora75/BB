"""Targeted closure evidence; no production changes and no performance rerun."""
import base64
import io
import json
import unittest
from copy import deepcopy
from unittest.mock import patch
from PIL import Image, ImageChops
from .test_composer import ROOT
from .composer import Composer
from ..por02.generator import Generator
from ..por01.bundle import canonical,digest
from ..por01.test_contract import ContractTests
from ..por01.engine_revision import engine_identity
from .. import lab_equipment

SPECIES=("human","orc","elf","dwarf")
PROOFS=ROOT/"docs/architecture/pl07-3/preuves/original"

def decode(result):
    with Image.open(io.BytesIO(base64.b64decode(result["png"]))) as im:
        return im.copy()

class FinalReserves(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.g=Generator(ROOT)
        cls.c=Composer(ROOT)

    def request(self,species):
        return {"config":self.g.generate(species,"male",mode="qualification",seed="final-reserves")["config"],"mode":"qualification"}

    def test_CA11_two_catalogue_revisions(self):
        # Exercise two content-addressed catalogue revisions sharing the frozen assets.
        # The second is a test fixture, not a claimed historic production release.
        req=self.request("human")
        old=self.c.compose(req)
        catalogue=deepcopy(self.g.catalogue)
        catalogue["catalogueVersion"]="2"
        data=canonical(catalogue)
        sha=digest(data)
        path=ROOT/"docs/architecture/por01/bundle"/("catalogue-"+sha+".json")
        self.assertFalse(path.exists())
        revised=deepcopy(req)
        revised["config"]["provenance"].update(catalogueVersion="2",catalogueSha256=sha)
        try:
            path.write_bytes(data)
            new=self.c.compose(revised)
            again=self.c.compose(req)
            self.assertEqual(new["provenance"]["catalogueSha256"],sha)
            self.assertEqual(old["metrics"]["pixelSha256"],new["metrics"]["pixelSha256"])
            self.assertEqual(old["png"],again["png"])
            self.assertNotEqual(old["provenance"]["catalogueSha256"],sha)
        finally:
            path.unlink(missing_ok=True)

    def test_CA13_no_network(self):
        def denied(*args,**kwargs):
            raise AssertionError("Network forbidden")
        with patch("socket.socket",side_effect=denied),patch("socket.create_connection",side_effect=denied),patch("socket.getaddrinfo",side_effect=denied):
            c=Composer(ROOT)
            for species in SPECIES:
                self.assertTrue(c.compose(self.request(species))["ok"])

    def test_CA15_historic_pixel_hashes(self):
        converter=ContractTests()
        converter.catalogue,converter.manifest=self.g.catalogue,self.g.manifest
        corpus=json.loads((PROOFS/"r3-corpus.json").read_text(encoding="utf-8"))
        report=json.loads((PROOFS/"r3-report.json").read_text(encoding="utf-8"))
        expected={r["index"]:r for r in report["pools"][0]["cold"]["results"]}
        # 16 fixed historical inputs, four per species.
        counts=dict.fromkeys(SPECIES,0)
        for index,species,native in corpus:
            if counts[species]>=4: continue
            counts[species]+=1
            config=converter.convert(species,native)
            config["provenance"].update(engine_identity(self.g.manifest))
            result=self.c.compose({"config":config,"mode":"qualification"})
            self.assertEqual(result["metrics"]["pixelSha256"],expected[index]["pixel_sha256"],(index,species))
        self.assertEqual(counts,dict.fromkeys(SPECIES,4))

    def test_CA18_equipment_support(self):
        for species in SPECIES:
            req=self.request(species)
            base=decode(self.c.compose(req))
            data,components=lab_equipment.equipment_catalogue(ROOT,species)
            positions=lab_equipment.native_positions(data,lab_equipment.shared_positions(ROOT))
            for position,native in positions.items():
                for helmet in ("0","1"):
                    support=Image.new("L",(512,512))
                    for slot in (["armor","helmet"] if helmet=="1" else ["armor"]):
                        layer=lab_equipment.read_resource(ROOT,components[data["positions"][native][slot]],"RGBA",species)
                        support=ImageChops.lighter(support,layer.getchannel("A"))
                    forbidden=support.point([255]+[0]*255)
                    context={"position":position,"helmet_visible":helmet,"team_primary":"#123456","team_secondary":"#abcdef"}
                    equipped=decode(self.c.compose(dict(req,context=context)))
                    for ch in ImageChops.difference(base,equipped).split():
                        self.assertFalse(ImageChops.multiply(ch,forbidden).getbbox(),(species,position,helmet))
