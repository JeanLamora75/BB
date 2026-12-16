"""Synthetic fast-path equivalence; does not claim native assets or Windows qualification."""
import ast
import base64
import contextlib
import hashlib
import io
import os
import platform
import tempfile
import time
import unittest
import uuid
import zlib
from pathlib import Path
from types import SimpleNamespace
import psutil
from PIL import Image, __version__ as pillow_version

ROOT = Path(__file__).resolve().parents[2]

class FastComposerTest(unittest.TestCase):
    def test_same_pixels_and_default_contract_for_all_races(self):
        tree = ast.parse((ROOT / "scripts/portraits/v2/por03/composer.py").read_text(encoding="utf-8"))
        cls = next(n for n in tree.body if isinstance(n, ast.ClassDef) and n.name == "Composer")
        method = next(n for n in cls.body if isinstance(n, ast.FunctionDef) and n.name == "compose")
        pixels = Image.new("RGBA", (512, 512), (20, 40, 60, 127))
        lab = SimpleNamespace(ROOT=ROOT, catalog=lambda: {}, render=lambda *_: pixels.copy())
        animal = SimpleNamespace(render_selection=lambda *_: pixels.copy())
        def reject(code, **_):
            raise ValueError(code)
        ns = dict(globals(), portrait_lab=lab, lab_orc=animal, lab_elf=animal, lab_dwarf=animal,
                  reject=reject, native_selection=lambda *_: {}, digest=lambda b: hashlib.sha256(b).hexdigest(),
                  local_session=lambda *_: contextlib.nullcontext(), chromatic_session=lambda *_: contextlib.nullcontext(),
                  resize_session=lambda *_: contextlib.nullcontext(), apply_master_alpha=lambda root, img, *_: img)
        exec(compile(ast.Module(body=[method], type_ignores=[]), "<compose>", "exec"), ns)
        with tempfile.TemporaryDirectory() as tmp:
            stage = Path(tmp)
            for race in ("human", "orc", "elf", "dwarf"):
                row = {"speciesId":race,"gender":"male","status":"homologated","template":{}}
                config = {"identity":{"speciesId":race,"gender":"male"},
                          "provenance":{"catalogueSha256":"a","resourceManifestSha256":"b"}}
                compositor = SimpleNamespace(root=ROOT, snapshot=("a","b"), manifest={},
                    cache=SimpleNamespace(profile={},bytes=0,hits=0,misses=0), prepare=lambda *_: row)
                request = {"config":config,"mode":"production","context":{}}
                legacy = ns["compose"](compositor, request)
                # Prove the trusted path does not redo prepare.
                compositor.prepare = lambda *_: self.fail("duplicate preparation")
                fast = ns["compose"](compositor,request,studio_stage=stage,generated_row=row)
                self.assertEqual(legacy["provenance"]["pngCompression"],6)
                self.assertEqual(fast["provenance"]["pngCompression"],1)
                self.assertNotIn("png", fast)
                self.assertEqual(legacy["metrics"]["pixelSha256"],fast["metrics"]["pixelSha256"])
                data = (stage / fast["file"]).read_bytes()
                self.assertEqual(hashlib.sha256(data).hexdigest(),fast["metrics"]["pngSha256"])
                with Image.open(io.BytesIO(data)) as a, Image.open(io.BytesIO(base64.b64decode(legacy["png"]))) as b:
                    self.assertEqual(a.mode,b.mode)
                    self.assertEqual(a.size,b.size)
                    self.assertEqual(a.tobytes(),b.tobytes())
                with self.assertRaises(ValueError):
                    ns["compose"](compositor,request,studio_stage=stage,generated_row={**row,"status":"candidate"})

if __name__ == "__main__":
    unittest.main()
