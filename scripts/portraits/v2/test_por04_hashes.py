import json
import pathlib
import subprocess
import unittest
from por04_hashes import canonical, identity_hash, composition_hash, render_hash

ROOT = pathlib.Path(__file__).resolve().parents[3]
MODULE = (ROOT / "src/data-studio/services/por04-hashes.mjs").as_uri()

class HashParity(unittest.TestCase):
    def test_vectors(self):
        identities = [
            {"species": "human", "components": {"nose": i, "hair": None},
             "unicode": {"\U00010000": "é", "\ue000": "e\u0301"},
             "flags": [True, False, None], "integer": 9007199254740991}
            for i in range(12)
        ]
        vectors = [{"identity": identity, "context": {"helmet": bool(i % 2)},
                    "resources": {"engine": "v2", "revision": i},
                    "size": size, "format": "webp" if i % 2 else "png",
                    "encoder": {"version": "fixture-v1", "lossless": True}}
                   for i, identity in enumerate(identities)
                   for size in (64, 128, 256, 512)]
        expected = []
        for v in vectors:
            identity = identity_hash(v["identity"])
            composition = composition_hash(identity, v["context"], v["resources"])
            expected.append([canonical(v["identity"]), identity, composition,
                             render_hash(composition, v["size"], v["format"], v["encoder"])])
        js = """
import fs from 'node:fs';
const m = await import(process.argv[1]);
const vectors = JSON.parse(fs.readFileSync(0,'utf8'));
console.log(JSON.stringify(vectors.map(v => {
  const i=m.identityHash(v.identity);
  const c=m.compositionHash(i,v.context,v.resources);
  return [m.canonical(v.identity),i,c,m.renderHash(c,v.size,v.format,v.encoder)];
})));
"""
        p = subprocess.run(["node", "--input-type=module", "-e", js, MODULE],
                           input=json.dumps(vectors), text=True, encoding="utf-8",
                           capture_output=True, check=True, timeout=30)
        self.assertEqual(len(expected), 48)
        self.assertEqual(json.loads(p.stdout), expected)

    def test_invariants(self):
        a = identity_hash({"b": 2, "a": None})
        self.assertEqual(a, identity_hash({"a": None, "b": 2}))
        self.assertNotEqual(a, identity_hash({"b": 2}))
        c = composition_hash(a, {"helmet": False}, {"engine": "v2"})
        self.assertNotEqual(c, composition_hash(a, {"helmet": True}, {"engine": "v2"}))
        self.assertNotEqual(c, composition_hash(a, {"helmet": False}, {"engine": "v3"}))
        self.assertNotEqual(render_hash(c, 64, "png", {"v": 1}),
                            render_hash(c, 128, "png", {"v": 1}))
        self.assertNotEqual(render_hash(c, 64, "png", {"v": 1}),
                            render_hash(c, 64, "webp", {"v": 1}))
        self.assertNotEqual(render_hash(c,64,"png",{"v":1}), render_hash(c,64,"png",{"v":2}))
        self.assertNotEqual(identity_hash({"component":{"id":"a","revision":1}}),identity_hash({"component":{"id":"a","revision":2}}))
        for invalid in (1.5, float("nan"), 2**53, "\ud800"):
            with self.assertRaises((ValueError, UnicodeError)):
                canonical(invalid)

if __name__ == "__main__":
    unittest.main()
