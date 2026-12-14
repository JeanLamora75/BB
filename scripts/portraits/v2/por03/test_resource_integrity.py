import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from unittest.mock import patch
from .composer import Composer, Rejected
from .resource_cache import ResourceCache
from ..por01.bundle import digest

class ResourceIntegrityTests(unittest.TestCase):
    def test_corrupted_manifest_resource(self):
        from ..por02.generator import Generator
        root=Path(__file__).resolve().parents[4]
        generator=Generator(root)
        result=generator.generate("human","male",mode="qualification",seed="integrity")
        self.assertTrue(result["ok"])
        from . import composer
        real=composer.local_bytes
        target="assets/portraits/species/human/male/base/human-male-base-original.png"
        def corrupt(base,path):
            return b"corrupt" if path==target else real(base,path)
        with patch.object(composer,"local_bytes",side_effect=corrupt):
            with self.assertRaises(Rejected) as caught:
                Composer(root).prepare(result["config"],"qualification")
        self.assertEqual(caught.exception.diagnostics[0]["code"],"RESOURCE_DIGEST_MISMATCH")

    def test_private_cache_isolation(self):
        a,b=ResourceCache("."),ResourceCache(".")
        self.assertEqual(a.get("bytes","test",lambda:b"a",1),b"a")
        self.assertEqual(b.get("bytes","test",lambda:b"b",1),b"b")
        a.clear()
        self.assertEqual(b.get("bytes","test",lambda:b"c",1),b"b")

    def test_reload_after_eviction_checks_manifest(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp).resolve()
            target=root/"asset.png"
            target.write_bytes(b"original")
            cache=ResourceCache(root,budget=4096)
            cache.bind_manifest({"resources":{"asset.png":digest(b"original")}})
            self.assertEqual(cache.get("bytes",target,target.read_bytes,512),b"original")
            # An isolated cache eviction forces a new verified resource read.
            for i in range(20):
                cache.get("metadata",i,lambda:bytes(1000),512)
            self.assertNotIn(("bytes",target),cache.entries)
            target.write_bytes(b"corrupted")
            with self.assertRaisesRegex(ValueError,"RESOURCE_DIGEST_MISMATCH"):
                cache.get("bytes",target,target.read_bytes,512)
            self.assertNotIn(("bytes",target),cache.entries)

    def test_manifest_rejects_outside_root(self):
        with TemporaryDirectory() as tmp:
            root=Path(tmp).resolve()/"worker"
            root.mkdir()
            outside=root.parent/"asset.png"
            outside.write_bytes(b"outside")
            cache=ResourceCache(root)
            cache.bind_manifest({"resources":{}})
            with self.assertRaisesRegex(ValueError,"RESOURCE_OUTSIDE_ROOT"):
                cache.get("bytes",outside,outside.read_bytes,512)
