import unittest
from pathlib import Path
from copy import deepcopy
from .generator import Generator, DEFAULT_POLICY, morphology

class GeneratorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.g=Generator(Path.cwd())
    def gen(self,species="human",**kw):
        return self.g.generate(species,"male",mode="qualification",seed="test",**kw)
    def test_catalogues(self):
        for species in ("human","orc","elf","dwarf"):
            self.assertTrue(self.gen(species)["ok"])
            self.assertEqual(self.g.generate(species,"female")["diagnostics"][0]["code"],"CATALOGUE_UNAVAILABLE")
            self.assertEqual(self.g.generate(species,"male")["diagnostics"][0]["code"],"NOT_HOMOLOGATED")
    def test_reproducibility(self):
        a=self.gen();self.assertEqual(a,self.gen())
        c=deepcopy(a["config"]);c["generation"]["seed"]="other"
        self.assertEqual(morphology(c),morphology(a["config"]))
        self.assertEqual(self.gen(existing=c)["diagnostics"][0]["code"],"EXISTING_CONFIGURATION")
    def test_bounds(self):
        for value in (0,1):
            p=deepcopy(DEFAULT_POLICY);p.update(defaultOptional=value,scar=value,tattoo=value,maxRetries=0)
            for species in ("human","orc","elf","dwarf"):
                r=self.gen(species,policy=p);self.assertTrue(r["ok"],r)
                c=r["config"]
                row=next(x for x in self.g.catalogue["species"] if x["speciesId"]==species and x["gender"]=="male")
                for k,s in row["slots"].items():
                    if k not in ("scar","tattoo") and s["optional"]:
                        self.assertEqual(c["components"][k] is not None,bool(value))
                r2=self.gen(species,policy=p,team=[c])
                self.assertTrue(r2["duplicate"]);self.assertEqual(r2["attempts"],1)
    def test_batch(self):
        results=self.g.batch([{"species":"orc","gender":"male","mode":"qualification"},{"species":"orc","gender":"female"},{}])
        self.assertEqual([r["ok"] for r in results],[True,False,False])
    def test_palette_sync(self):
        for species in ("human","orc","elf","dwarf"):
            c=self.gen(species)["config"]
            colours=[c["palettes"][k] for k in ("hair_color","brow_color","beard_color") if k in c["palettes"]]
            self.assertTrue(not colours or all(x==colours[0] for x in colours))
    def test_invalid_policy(self):
        p=deepcopy(DEFAULT_POLICY);p["scar"]=1.1
        self.assertFalse(self.gen(policy=p)["ok"])

    def test_ca13_incompatible_references(self):
        from ..por01.graphics import validate_graphics
        from ..por01.validation import validate_player
        for species in ("human","orc","elf","dwarf"):
            c=self.gen(species)["config"]
            def codes(x):
                return {e["code"] for e in validate_graphics(x,self.g.catalogue,self.g.manifest,self.g.root,production=False,verify_resources=False)}
            wrong=deepcopy(c);wrong["template"]["revision"]="unknown"
            self.assertIn("TEMPLATE_MISMATCH",codes(wrong))
            wrong=deepcopy(c);wrong["components"]["eyes"]["revision"]="unknown"
            self.assertIn("UNKNOWN_REFERENCE",codes(wrong))
            wrong=deepcopy(c);wrong["components"]["not-applicable"]=None
            self.assertIn("SLOT_NOT_APPLICABLE",codes(wrong))
            wrong=deepcopy(c);wrong["identity"]["gender"]="female"
            self.assertIn("CATALOGUE_UNAVAILABLE",codes(wrong))
            self.assertTrue(validate_player({"race_id":species,"gender":"female","portrait_config":c},permanent_paths=set()))

    def test_ca14_multiple_active_revisions(self):
        from unittest.mock import patch
        catalogue=deepcopy(self.g.catalogue)
        row=next(r for r in catalogue["species"] if r["speciesId"]=="human" and r["gender"]=="male")
        option=deepcopy(row["slots"]["eyes"]["options"][0])
        option["revision"]="second-active"
        row["slots"]["eyes"]["options"].append(option)
        with patch.object(self.g,"catalogue",catalogue):
            r=self.gen()
        self.assertFalse(r["ok"])
        self.assertIn("MULTIPLE_ACTIVE_REVISIONS",r["diagnostics"][0]["detail"])

    def test_ca17_weighted_palettes(self):
        from collections import Counter
        from math import sqrt
        row=next(r for r in self.g.catalogue["species"] if r["speciesId"]=="elf" and r["gender"]=="male")
        p=deepcopy(DEFAULT_POLICY)
        targets={}
        for key,family,role in (("skinWeights","skins","skin"),("irisWeights","iris","iris_color")):
            ids=[o["id"] for o in row["palettes"][family]]
            self.assertGreaterEqual(len(ids),3)
            p[key]={v:0 for v in ids}
            p[key].update({ids[0]:3,ids[1]:1})
            targets[role]=ids[:2]
        n=1000
        counts={role:Counter() for role in targets}
        for i in range(n):
            r=self.g.generate("elf","male",mode="qualification",seed=f"weighted:{i}",policy=p)
            self.assertTrue(r["ok"],r)
            for role in targets:counts[role][r["config"]["palettes"][role]["id"]]+=1
        for role,ids in targets.items():
            self.assertEqual(set(counts[role]),set(ids))
            self.assertLessEqual(abs(counts[role][ids[0]]-750),5*sqrt(n*.75*.25))
        print("CA17 weighted counts:",dict(counts))

    def test_ca20_nonvisual_context(self):
        c=self.gen()["config"]
        other=deepcopy(c)
        other["generation"]["seed"]="different"
        other["identity"]["appearanceRevision"]=999
        other["provenance"]["engineBuildId"]="different"
        other["equipment"]["contextTest"]="different"
        other["team_id"]="different"
        self.assertEqual(morphology(c),morphology(other))
        other["components"]["eyes"]["id"]="different"
        self.assertNotEqual(morphology(c),morphology(other))

    def test_ca23_exhaustive_singleton(self):
        # Restricted test-only subset of real references, never published as a catalogue.
        from unittest.mock import patch
        from ..por01.bundle import canonical,digest
        cat=deepcopy(self.g.catalogue)
        row=next(r for r in cat["species"] if r["speciesId"]=="orc" and r["gender"]=="male")
        for slot in row["slots"].values():slot["options"]=slot["options"][:1]
        for family in row["palettes"]:row["palettes"][family]=row["palettes"][family][:1]
        provenance=dict(self.g.provenance,catalogueSha256=digest(canonical(cat)))
        p=deepcopy(DEFAULT_POLICY);p.update(defaultOptional=0,scar=0,tattoo=0,maxRetries=8)
        with patch.object(self.g,"catalogue",cat),patch.object(self.g,"provenance",provenance):
            first=self.gen("orc",policy=p)
            self.assertTrue(first["ok"],first)
            r=self.g.generate("orc","male",mode="qualification",seed="different",policy=p,team=[first["config"]])
            self.assertTrue(r["ok"],r)
            self.assertEqual(morphology(first["config"]),morphology(r["config"]))
            self.assertEqual(r["attempts"],9)
            self.assertTrue(r["duplicate"])
            self.assertEqual(r["diagnostics"][0]["code"],"DUPLICATE_ACCEPTED")

if __name__=="__main__":unittest.main()
