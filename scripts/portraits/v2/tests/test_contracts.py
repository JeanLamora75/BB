import unittest
from scripts.portraits.v2.contracts import validate, ContractError
from scripts.portraits.v2.resolver import resolve, ResolutionError

class ContractTests(unittest.TestCase):
    def manifest(self):
        return dict(schemaVersion=2, productionId="T03-r1", componentId="T03",
                    componentRevision=1, templateId="human-male-png-v1",
                    mode="candidate", scenarioProfileId="scenario-v1",
                    compatibilityProfileId="compat-v1", outputProfile="standard",
                    publicationPolicy="candidate-evidence")

    def test_single_candidate(self):
        validate("production-manifest", self.manifest())
        for extra in ({"components": ["T03", "T04"]}, {"componentId": ["T03", "T04"]}):
            with self.assertRaises(ContractError):
                validate("production-manifest", dict(self.manifest(), **extra))

    def test_unknown_version(self):
        with self.assertRaises(ContractError):
            validate("production-manifest", dict(self.manifest(), schemaVersion=3))

    def test_unknown_contract(self):
        with self.assertRaises(ContractError):
            validate("unknown", {})

    def test_incomplete_catalogue(self):
        with self.assertRaises(ResolutionError):
            resolve(".", "0"*40, self.manifest(), {})


class ResourceTests(unittest.TestCase):
    def setUp(self):
        import tempfile
        from pathlib import Path
        import subprocess
        import hashlib
        from PIL import Image
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        def git(*args):
            return subprocess.check_output(["git", "-C", str(self.root), *args], stderr=subprocess.PIPE)
        git("init")
        git("config", "user.email", "test@example.invalid")
        git("config", "user.name", "Fixture")
        Image.new("RGBA", (512, 512)).save(self.root / "layer.png")
        Image.new("RGB", (512, 512)).save(self.root / "rgb.png")
        Image.new("RGBA", (32, 32)).save(self.root / "small.png")
        git("add", ".")
        git("commit", "-m", "fixture")
        self.commit = git("rev-parse", "HEAD").decode().strip()
        self.resource = lambda name: dict(path=name, sha256=hashlib.sha256((self.root / name).read_bytes()).hexdigest())

    def test_valid_png(self):
        from scripts.portraits.v2.resolver import _resource
        resource = self.resource("layer.png")
        self.assertEqual(_resource(self.root, self.commit, resource, "RGBA", (512,512)), resource)

    def test_sha_mismatch(self):
        from scripts.portraits.v2.resolver import _resource
        with self.assertRaisesRegex(ResolutionError, "SHA-256"):
            _resource(self.root, self.commit, dict(path="layer.png", sha256="0"*64), "RGBA", (512,512))

    def test_missing_and_unsafe_paths(self):
        from scripts.portraits.v2.resolver import _resource
        for path in ("missing.png", "../outside.png", "/outside.png"):
            with self.subTest(path=path), self.assertRaises(ResolutionError):
                _resource(self.root, self.commit, dict(path=path, sha256="0"*64), "RGBA", (512,512))

    def test_wrong_format_or_dimensions(self):
        from scripts.portraits.v2.resolver import _resource
        for path in ("rgb.png", "small.png"):
            with self.subTest(path=path), self.assertRaises(ResolutionError):
                _resource(self.root, self.commit, self.resource(path), "RGBA", (512,512))

    def test_working_tree_changes_ignored(self):
        from scripts.portraits.v2.resolver import _resource
        resource = self.resource("layer.png")
        (self.root / "layer.png").write_bytes(b"modified")
        self.assertEqual(_resource(self.root, self.commit, resource, "RGBA", (512,512)), resource)


if __name__ == "__main__":
    unittest.main()
