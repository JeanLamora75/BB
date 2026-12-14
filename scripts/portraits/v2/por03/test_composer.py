import base64
import io
import unittest
from copy import deepcopy
from pathlib import Path
from PIL import Image
from .composer import Composer, Rejected
from .resource_cache import ResourceCache
from ..por02.generator import Generator

ROOT=Path(__file__).resolve().parents[4]

class CompositionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.generator=Generator(ROOT)
        cls.composer=Composer(ROOT)

    def request(self,species):
        result=self.generator.generate(species,"male",mode="qualification",seed="por03-test")
        self.assertTrue(result["ok"],result)
        return {"config":result["config"],"mode":"qualification"}

    def test_native_four(self):
        for species in ("human","orc","elf","dwarf"):
            with self.subTest(species=species):
                request=self.request(species)
                before=deepcopy(request)
                a=self.composer.compose(request)
                b=self.composer.compose(dict(request,id="different"))
                self.assertEqual(request,before)
                self.assertEqual(a["png"],b["png"])
                with Image.open(io.BytesIO(base64.b64decode(a["png"]))) as image:
                    self.assertEqual((image.format,image.mode,image.size),("PNG","RGBA",(512,512)))
                    image.load()
                self.assertLessEqual(b["metrics"]["cacheBytes"],128*1024*1024)

    def test_rejections(self):
        request=self.request("orc")
        for bad in (dict(request,mode="production"),dict(request,portrait_path="custom.png"),dict(request,config={})):
            with self.assertRaises(Rejected):
                self.composer.compose(bad)

    def test_cache(self):
        cache=ResourceCache(ROOT,budget=4096)
        for i in range(100):
            cache.get("bytes",i,lambda:bytes(1000),512)
        self.assertLessEqual(cache.bytes,4096)
        self.assertGreater(cache.misses,0)
        cache.clear()
        self.assertEqual(cache.bytes,0)

    def test_missing_and_corrupt_archive(self):
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            request=self.request("orc")
            sha=request["config"]["provenance"]["catalogueSha256"]
            target=root/"docs/architecture/por01/bundle"/("catalogue-"+sha+".json")
            target.parent.mkdir(parents=True)
            with self.assertRaises(FileNotFoundError):
                Composer(root).compose(request)
            target.write_bytes(b"corrupted archive")
            with self.assertRaises(Rejected) as caught:
                Composer(root).compose(request)
            self.assertEqual(caught.exception.diagnostics[0]["code"],"ARCHIVE_DIGEST_MISMATCH")
            self.assertNotEqual(target.read_bytes(),(ROOT/target.relative_to(root)).read_bytes())

    def test_equipment_context(self):
        from ..lab_equipment import options
        for species in ("human","orc","elf","dwarf"):
            with self.subTest(species=species):
                request=self.request(species)
                baseline=deepcopy(request)
                available=options(ROOT,species)["positions"]
                self.assertTrue(available)
                context={"position":available[0]["id"],"helmet_visible":"0","team_primary":"#123456","team_secondary":"#abcdef"}
                a=self.composer.compose(dict(request,context=context))
                b=self.composer.compose(dict(request,context=dict(context,team_primary="#fedcba")))
                self.assertTrue(a["ok"] and b["ok"])
                self.assertNotEqual(a["png"],b["png"])
                self.assertEqual(request,baseline)
                self.assertTrue(a["provenance"]["equipmentReferences"])

    def test_chromatic_cache_native_pixel_parity(self):
        from unittest.mock import patch
        from contextlib import nullcontext
        from . import composer
        optimized=Composer(ROOT)
        reference=Composer(ROOT)
        for species in ("human","orc","elf","dwarf"):
            for i in range(4):
                result=self.generator.generate(species,"male",mode="qualification",seed=f"chromatic-parity-{species}-{i}")
                self.assertTrue(result["ok"])
                request={"config":result["config"],"mode":"qualification"}
                with patch.object(composer,"chromatic_session",lambda cache:nullcontext()), patch.object(composer,"resize_session",lambda cache:nullcontext()):
                    expected=reference.compose(request)
                actual=optimized.compose(request)
                repeated=optimized.compose(request)
                self.assertEqual(expected["png"],actual["png"])
                self.assertEqual(actual["png"],repeated["png"])
                self.assertLessEqual(repeated["metrics"]["cacheBytes"],128*1024*1024)

    def test_resize_cache_exact_and_isolated(self):
        from .resize_cache import resize_session
        image=Image.new("RGBA",(1024,1024),(25,65,125,255))
        image.putpixel((500,500),(200,10,90,128))
        expected=image.resize((512,512),Image.Resampling.LANCZOS)
        cache=ResourceCache(ROOT)
        with resize_session(cache):
            first=image.resize((512,512),Image.Resampling.LANCZOS)
            first.putpixel((0,0),(0,0,0,0))
            second=image.resize((512,512),Image.Resampling.LANCZOS)
            self.assertEqual(second.tobytes(),expected.tobytes())
            self.assertEqual(cache.profile["base_resize"]["hits"],1)
            image.putpixel((500,500),(0,255,0,255))
            third=image.resize((512,512),Image.Resampling.LANCZOS)
            self.assertNotEqual(third.tobytes(),expected.tobytes())
        self.assertEqual(cache.profile["base_resize"]["misses"],2)
