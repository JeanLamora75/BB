import base64
import hashlib
import io
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from scripts.portraits.v2.por04_cache import DiskCache, PortraitCache

class Fixture:
    calls=0
    def compose(self,request):
        self.calls+=1
        out=io.BytesIO()
        Image.new("RGBA",(512,512),(45,60,90,255)).save(out,format="PNG")
        data=out.getvalue()
        return {"ok":True,"png":base64.b64encode(data).decode(),
                "metrics":{"pngSha256":hashlib.sha256(data).hexdigest()}}

def projection(composer,request):
    if request.get("portrait_path") is not None:
        raise ValueError("CUSTOM_PORTRAIT_PROTECTED")
    return {"identityHash":"a"*64,"compositionHash":"b"*64}

class CacheTests(unittest.TestCase):
    def test_variants_and_recovery(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            disk=DiskCache(root/"cache",root/"repo")
            composer=Fixture()
            cache=PortraitCache(disk,composer,projection)
            keys=set()
            for size in (64,128,256,512):
                for fmt,profile in (("png","lossless"),("webp","lossless"),("webp","Q85"),("webp","Q75")):
                    result=cache.render({},size,fmt,profile)
                    keys.add(result["renderHash"])
                    self.assertEqual(result,cache.render({},size,fmt,profile))
            self.assertEqual(len(keys),16)
            self.assertEqual(composer.calls,1)
            disk.path("L2","b"*64).write_bytes(b"corrupt")
            for key in keys:
                disk.path("L3",key).unlink()
            cache.render({},64)
            self.assertEqual(composer.calls,2)
            self.assertEqual(disk.metrics["corrupt"],1)
            with self.assertRaises(ValueError):
                cache.render({"portrait_path":"custom.png"})
            with self.assertRaises(ValueError):
                disk.path("L2","../bad")

if __name__=="__main__":
    unittest.main()
