import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from PIL import Image
from .master_alpha import apply_master_alpha, AlphaError
from ..por01.bundle import digest

class MasterAlphaTests(unittest.TestCase):
    def test_native_transparency(self):
        image=Image.new("RGBA",(512,512),(40,60,80,255))
        image.putpixel((0,0),(40,60,80,0))
        self.assertIs(apply_master_alpha(".",image,{},{"resources":{}}),image)

    def test_opaque_requires_approved_mask(self):
        image=Image.new("RGBA",(512,512),(40,60,80,255))
        with self.assertRaisesRegex(AlphaError,"APPROVED_SILHOUETTE_REQUIRED"):
            apply_master_alpha(".",image,{},{"resources":{}})

    def test_frozen_mask_preserves_rgb(self):
        image=Image.new("RGBA",(512,512),(40,60,80,255))
        template={"id":"test","revision":"test"}
        with TemporaryDirectory() as tmp:
            path=Path(tmp)/"silhouette.png"
            mask=Image.new("L",image.size,255)
            mask.putpixel((0,0),0)
            mask.save(path)
            sha=digest(path.read_bytes())
            manifest={"resources":{"silhouette.png":sha}}
            ref={"path":"silhouette.png","sha256":sha,"status":"approved","template":template}
            result=apply_master_alpha(tmp,image,template,manifest,ref)
            self.assertEqual(result.getchannel("A").getextrema(),(0,255))
            self.assertEqual(result.convert("RGB").tobytes(),image.convert("RGB").tobytes())
            self.assertEqual(image.getchannel("A").getextrema(),(255,255))
            path.write_bytes(b"corrupt")
            with self.assertRaisesRegex(AlphaError,"SILHOUETTE_DIGEST_MISMATCH"):
                apply_master_alpha(tmp,image,template,manifest,ref)
