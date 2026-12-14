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

if __name__=="__main__":unittest.main()
