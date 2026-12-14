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
