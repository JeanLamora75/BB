import hashlib
import shutil
from copy import deepcopy
from scripts.portraits.v2.por04_projection import project
import io
from PIL import Image, ImageChops, ImageStat
import tempfile
import unittest
import time
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
from scripts.portraits.v2.por03.composer import Composer
from scripts.portraits.v2.por04_cache import DiskCache, PortraitCache

class NativeTests(unittest.TestCase):
    def test_projection_context(self):
        from scripts.portraits.v2.lab_equipment import options
        root=Path.cwd().resolve()
        generator=Generator(root)
        composer=Composer(root)
        for species in ("human","orc","elf","dwarf"):
            a=generator.generate(species,"male",mode="qualification",seed="por04-context-a")["config"]
            b=generator.generate(species,"male",mode="qualification",seed="por04-context-b")["config"]
            request={"config":a,"mode":"qualification"}
            initial=project(composer,request)
            different=project(composer,{"config":b,"mode":"qualification"})
            self.assertNotEqual(initial["identityHash"],different["identityHash"])
            positions=options(root,species)["positions"]
            self.assertTrue(positions)
            position=positions[0]["id"]
            ctx={"position":position,"team_primary":"#aabbcc"}
            equipped=project(composer,{**request,"context":ctx})
            explicit=project(composer,{**request,"context":{**ctx,"helmet_visible":"1","team_secondary":"","team_primary":"#AABBCC"}})
            recolored=project(composer,{**request,"context":{**ctx,"team_primary":"#112233"}})
            self.assertEqual(equipped,explicit)
            self.assertEqual(initial["identityHash"],equipped["identityHash"])
            self.assertEqual(equipped["identityHash"],recolored["identityHash"])
            self.assertNotEqual(initial["compositionHash"],equipped["compositionHash"])
            self.assertNotEqual(equipped["compositionHash"],recolored["compositionHash"])
            with tempfile.TemporaryDirectory() as tmp:
                disk=DiskCache(Path(tmp).resolve()/"cache",root)
                service=PortraitCache(disk,composer)
                first=service.render(request,64)
                second=service.render({"config":b,"mode":"qualification"},64)
                self.assertNotEqual(first["compositionHash"],second["compositionHash"])
                self.assertTrue(disk.path("L2",first["compositionHash"]).exists())
                self.assertEqual(service.render(request,64),first)

    def test_d13_exact_equipment_effect(self):
        from unittest.mock import patch
        from scripts.portraits.v2.por04_projection import equipment_effect
        from scripts.portraits.v2 import lab_equipment
        root=Path.cwd().resolve()
        generator=Generator(root)
        composer=Composer(root)
        # Native candidates: casing/explicit defaults do not change the
        # effective equipment and distinct effective recolouring does.
        for species in ("human","orc","elf","dwarf"):
            config=generator.generate(species,"male",mode="qualification",seed="por04-d13")["config"]
            request={"config":config,"mode":"qualification"}
            pos=lab_equipment.options(root,species)["positions"][0]["id"]
            original=project(composer,{**request,"context":{"position":pos,"team_primary":"#aabbcc"}})
            equivalent=project(composer,{**request,"context":{"position":pos,"team_primary":"#AABBCC","helmet_visible":"1","team_secondary":""}})
            self.assertEqual(original,equivalent)
            self.assertNotEqual(original["compositionHash"],project(composer,{**request,"context":{"position":pos,"team_primary":"#112233"}})["compositionHash"])
        # Exact native recolour algorithm: colours cannot alter black pixels.
        # A synthetic fixture makes this a deterministic causal test without
        # editing any native resource or composing an entire portrait.
        equipment_effect.cache_clear()
        component={"id":"fixture","colorRoles":{"team-primary":{},"team-secondary":{}}}
        catalogue={"positions":{"lineman":{"armor":"fixture"}}}
        layer=Image.new("RGBA",(512,512),(0,0,0,255))
        primary=Image.new("L",(512,512),0)
        secondary=Image.new("L",(512,512),0)
        primary.paste(255,(0,0,256,512))
        secondary.paste(255,(256,0,512,512))
        def resource(_root,entry,mode,_species):
            if mode=="RGBA": return layer.copy()
            return (primary if entry is component["colorRoles"]["team-primary"] else secondary).copy()
        try:
            with patch.object(lab_equipment,"equipment_catalogue",return_value=(catalogue,{"fixture":component})), patch.object(lab_equipment,"shared_positions",return_value={"lineman":{}}), patch.object(lab_equipment,"read_resource",side_effect=resource):
                a=equipment_effect(root,"human","fixture","lineman","0","#ff0000","#00ff00")
                b=equipment_effect(root,"human","fixture","lineman","0","#0000ff","#ffffff")
                self.assertEqual(a,b)
                layer.paste((128,128,128,255),(0,0,512,512))
                equipment_effect.cache_clear()
                a=equipment_effect(root,"human","fixture","lineman","0","#ff0000","#00ff00")
                b=equipment_effect(root,"human","fixture","lineman","0","#0000ff","#ffffff")
                self.assertNotEqual(a,b)
        finally:
            equipment_effect.cache_clear()

    def test_native_reconstruction(self):
        root=Path.cwd().resolve()
        generator=Generator(root)
        composer=Composer(root)
        started=time.perf_counter()
        with tempfile.TemporaryDirectory() as d:
            disk=DiskCache(Path(d).resolve()/"cache",root)
            cache=PortraitCache(disk,composer)
            replay=[]
            for species in ("human","orc","elf","dwarf"):
                for n in range(4):
                    generated=generator.generate(species,"male",mode="qualification",seed=f"por04-{species}-{n}")
                    self.assertTrue(generated["ok"],generated)
                    request={"config":generated["config"],"mode":"qualification"}
                    initial=project(composer,request)
                    changed=deepcopy(request)
                    changed["config"]["generation"]["seed"]="other-seed"
                    changed["config"]["identity"]["appearanceRevision"]+=1
                    changed["player_id"]="different-player"
                    changed["xp"]=123
                    changed["context"]={"helmet_visible":"0"}
                    self.assertEqual(initial,project(composer,changed))
                    first=cache.render(request,512)
                    replay.append((request,hashlib.sha256(first["bytes"]).digest()))
                    before=disk.metrics["writes"]
                    self.assertEqual(first,cache.render(request,512))
                    self.assertEqual(before,disk.metrics["writes"])
                    for size in (64,128,256,512):
                        with Image.open(io.BytesIO(first["bytes"])) as master:
                            reference=master.convert("RGBA")
                            if size!=512:
                                reference=reference.resize((size,size),Image.Resampling.LANCZOS)
                        for fmt,profile in (("png","lossless"),("webp","lossless"),("webp","Q85"),("webp","Q75")):
                            variant=cache.render(request,size,fmt,profile)
                            with Image.open(io.BytesIO(variant["bytes"])) as image:
                                self.assertEqual(image.size,(size,size))
                                self.assertEqual(image.format,fmt.upper())
                                pixels=image.convert("RGBA")
                                self.assertEqual(reference.getchannel("A").tobytes(),pixels.getchannel("A").tobytes())
                                if profile=="lossless":
                                    self.assertEqual(reference.tobytes(),pixels.tobytes())
                                else:
                                    error=ImageStat.Stat(ImageChops.difference(reference.convert("RGB"),pixels.convert("RGB"))).mean
                                    print("webp metric",species,n,size,profile,len(variant["bytes"]),error,flush=True)
                    disk.path("L2",first["compositionHash"]).unlink()
                    disk.path("L3",first["renderHash"]).unlink()
                    again=cache.render(request,512)
                    self.assertEqual(hashlib.sha256(first["bytes"]).digest(),hashlib.sha256(again["bytes"]).digest())
            shutil.rmtree(disk.root)
            disk=DiskCache(Path(d).resolve()/"cache",root)
            cache=PortraitCache(disk,Composer(root))
            for request,expected in replay:
                actual=cache.render(request,512)
                self.assertEqual(hashlib.sha256(actual["bytes"]).digest(),expected)
            print("native reconstruction metrics",disk.metrics,"seconds",time.perf_counter()-started,flush=True)

if __name__=="__main__":
    unittest.main()
