import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

from PIL import Image
from scripts.world.v2 import ter01
from scripts.portraits.v2.resolver import ResolutionError


class TerrainTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.git("init", "-q")
        self.git("config", "user.email", "test@example.invalid")
        self.git("config", "user.name", "Fixture")
        self.write(ter01.MANIFEST, ter01.EXPECTED)
        self.source = self.root / ter01.SOURCE
        self.source.parent.mkdir(parents=True)
        self.image = Image.new("RGBA", ter01.SIZE, (99, 130, 75, 255))
        self.image.putpixel((0, 0), (1, 2, 3, 255))
        self.image.putpixel((1023, 1023), (150, 100, 25, 255))
        self.image.save(self.source)
        self.commit("source")
        self.catalogue = ter01.catalogue_for(self.root, self.git("rev-parse", "HEAD"))
        self.write(ter01.CATALOGUE, self.catalogue)
        self.sha = self.commit("catalogue")

    def git(self, *args):
        return subprocess.check_output(["git", "-C", str(self.root), *args], stderr=subprocess.PIPE).decode().strip()

    def commit(self, msg):
        self.git("add", ".")
        self.git("commit", "-qm", msg)
        return self.git("rev-parse", "HEAD")

    def write(self, path, value):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(value), encoding="utf-8")

    def test_exact_source_and_mosaic(self):
        original = self.source.read_bytes()
        self.source.write_bytes(b"dirty worktree ignored")
        out = self.root / "output"
        ter01.produce(self.root, self.sha, out)
        self.assertEqual((out / "texture.png").read_bytes(), original)
        with Image.open(out / "mosaic.png") as mosaic:
            self.assertEqual(mosaic.size, (2048, 2048))
            for y in (0, 1024):
                for x in (0, 1024):
                    self.assertEqual(mosaic.crop((x,y,x+1024,y+1024)).tobytes(), self.image.tobytes())
        evidence = json.loads((out / "composition-evidence.json").read_text())
        self.assertEqual(evidence["sourceCommit"], self.sha)
        self.assertEqual(evidence["artisticStatus"], "PENDING_HUMAN")
        for name, digest in evidence["outputsSha256"].items():
            self.assertEqual(hashlib.sha256((out / name).read_bytes()).hexdigest(), digest)
        with self.assertRaises(FileExistsError):
            ter01.produce(self.root, self.sha, out)

    def test_reproducibility(self):
        a, b = self.root / "a", self.root / "b"
        ter01.produce(self.root, self.sha, a)
        ter01.produce(self.root, self.sha, b)
        for name in ("texture.png", "mosaic.png", "composition-evidence.json"):
            self.assertEqual((a / name).read_bytes(), (b / name).read_bytes())

    def test_wrong_hash(self):
        self.catalogue["source"]["sha256"] = "0"*64
        self.write(ter01.CATALOGUE, self.catalogue)
        with self.assertRaises(ResolutionError):
            ter01.produce(self.root, self.commit("wrong hash"), self.root / "bad")
        self.assertFalse((self.root / "bad").exists())

    def test_pending_source(self):
        self.catalogue["status"] = "pending-source"
        self.catalogue["source"]["sha256"] = None
        self.write(ter01.CATALOGUE, self.catalogue)
        with self.assertRaises(ValueError):
            ter01.produce(self.root, self.commit("pending"), self.root / "bad")

    def test_invalid_images(self):
        for i, image in enumerate((
            Image.new("RGBA", (512,512), (1,2,3,255)),
            Image.new("RGB", ter01.SIZE),
            Image.new("RGBA", ter01.SIZE, (1,2,3,254)),
        )):
            image.save(self.source)
            with self.assertRaises(ValueError):
                ter01.catalogue_for(self.root, self.commit("invalid " + str(i)))

    def test_invalid_manifest(self):
        self.write(ter01.MANIFEST, dict(ter01.EXPECTED, width=512))
        with self.assertRaises(ValueError):
            ter01.produce(self.root, self.commit("bad manifest"), self.root / "bad")

    def test_nonexact_commit(self):
        with self.assertRaises(ResolutionError):
            ter01.catalogue_for(self.root, "HEAD")

    def test_revision_r2_independent(self):
        target = self.root / ter01.R2_SOURCE
        self.image.save(target)
        self.write(ter01.R2_MANIFEST, ter01.R2_EXPECTED)
        source_commit = self.commit("R2 source")
        r2 = ter01.catalogue_for(self.root, source_commit, "R2")
        self.assertEqual(r2["variant"], "A-R2")
        self.assertEqual(r2["source"]["path"], ter01.R2_SOURCE)
        self.write(ter01.R2_CATALOGUE, r2)
        sha = self.commit("R2 catalogue")
        ter01.produce(self.root, sha, self.root / "r2", "R2")
        ter01.produce(self.root, sha, self.root / "r1")
        for revision, expected in (("r2", "A-R2"), ("r1", "A")):
            evidence = json.loads((self.root / revision / "composition-evidence.json").read_text())
            self.assertEqual(evidence["manifest"]["variant"], expected)
            self.assertTrue(evidence["quadrantsPixelIdentical"])

    def test_ter02_component_isolated(self):
        target = self.root / ter01.TER02_SOURCE
        self.image.save(target)
        self.write(ter01.TER02_MANIFEST, ter01.TER02_EXPECTED)
        source_commit = self.commit("TER02 source")
        cat = ter01.catalogue_for(self.root, source_commit, "TER02-A")
        self.assertEqual(cat["componentId"], "TER02")
        self.assertEqual(cat["source"]["path"], ter01.TER02_SOURCE)
        self.write(ter01.TER02_CATALOGUE, cat)
        sha = self.commit("TER02 catalogue")
        ter01.produce(self.root, sha, self.root / "ter02", "TER02-A")
        evidence = json.loads((self.root / "ter02" / "composition-evidence.json").read_text())
        self.assertEqual(evidence["manifest"]["componentId"], "TER02")
        self.assertTrue(evidence["quadrantsPixelIdentical"])
        ter01.produce(self.root, sha, self.root / "r1")
        self.assertEqual(json.loads((self.root / "r1" / "composition-evidence.json").read_text())["manifest"]["componentId"], "TER01")

    def test_ter03_component_isolated(self):
        target = self.root / ter01.TER03_SOURCE
        self.image.save(target)
        self.write(ter01.TER03_MANIFEST, ter01.TER03_EXPECTED)
        source_commit = self.commit("TER03 source")
        cat = ter01.catalogue_for(self.root, source_commit, "TER03-A")
        self.assertEqual(cat["componentId"], "TER03")
        self.assertEqual(cat["source"]["path"], ter01.TER03_SOURCE)
        self.write(ter01.TER03_CATALOGUE, cat)
        sha = self.commit("TER03 catalogue")
        ter01.produce(self.root, sha, self.root / "ter03", "TER03-A")
        evidence = json.loads((self.root / "ter03" / "composition-evidence.json").read_text())
        self.assertEqual(evidence["manifest"]["componentId"], "TER03")
        self.assertTrue(evidence["quadrantsPixelIdentical"])
        ter01.produce(self.root, sha, self.root / "r1")
        self.assertEqual(json.loads((self.root / "r1" / "composition-evidence.json").read_text())["manifest"]["componentId"], "TER01")

    def test_ter04_component_isolated(self):
        target = self.root / ter01.TER04_SOURCE
        self.image.save(target)
        self.write(ter01.TER04_MANIFEST, ter01.TER04_EXPECTED)
        source_commit = self.commit("TER04 source")
        cat = ter01.catalogue_for(self.root, source_commit, "TER04-A")
        self.assertEqual(cat["componentId"], "TER04")
        self.assertEqual(cat["source"]["path"], ter01.TER04_SOURCE)
        self.write(ter01.TER04_CATALOGUE, cat)
        sha = self.commit("TER04 catalogue")
        ter01.produce(self.root, sha, self.root / "ter04", "TER04-A")
        evidence = json.loads((self.root / "ter04" / "composition-evidence.json").read_text())
        self.assertEqual(evidence["manifest"]["componentId"], "TER04")
        self.assertTrue(evidence["quadrantsPixelIdentical"])
        ter01.produce(self.root, sha, self.root / "r1")
        self.assertEqual(json.loads((self.root / "r1" / "composition-evidence.json").read_text())["manifest"]["componentId"], "TER01")

    def test_uniform_seams(self):
        metrics = ter01.edge_metrics(Image.new("RGBA", ter01.SIZE, (1,2,3,255)))
        self.assertEqual(metrics["leftRightMeanAbsRGB"], [0,0,0])
        self.assertEqual(metrics["topBottomMeanAbsRGB"], [0,0,0])


if __name__ == "__main__":
    unittest.main()
