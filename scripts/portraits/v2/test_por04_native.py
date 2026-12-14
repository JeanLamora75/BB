import hashlib
import tempfile
import unittest
import time
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
from scripts.portraits.v2.por03.composer import Composer
from scripts.portraits.v2.por04_cache import DiskCache, PortraitCache

class NativeTests(unittest.TestCase):
    def test_native_reconstruction(self):
        root=Path.cwd().resolve()
        generator=Generator(root)
        composer=Composer(root)
        started=time.perf_counter()
        with tempfile.TemporaryDirectory() as d:
            disk=DiskCache(Path(d).resolve()/"cache",root)
            cache=PortraitCache(disk,composer)
            for species in ("human","orc","elf","dwarf"):
                for n in range(4):
                    generated=generator.generate(species,"male",mode="qualification",seed=f"por04-{species}-{n}")
                    self.assertTrue(generated["ok"],generated)
                    request={"config":generated["config"],"mode":"qualification"}
                    first=cache.render(request,512)
                    before=disk.metrics["writes"]
                    self.assertEqual(first,cache.render(request,512))
                    self.assertEqual(before,disk.metrics["writes"])
                    for fmt,profile in (("png","lossless"),("webp","lossless"),("webp","Q85"),("webp","Q75")):
                        cache.render(request,64,fmt,profile)
                    disk.path("L2",first["compositionHash"]).unlink()
                    disk.path("L3",first["renderHash"]).unlink()
                    again=cache.render(request,512)
                    self.assertEqual(hashlib.sha256(first["bytes"]).digest(),hashlib.sha256(again["bytes"]).digest())
            print("native reconstruction metrics",disk.metrics,"seconds",time.perf_counter()-started,flush=True)

if __name__=="__main__":
    unittest.main()
