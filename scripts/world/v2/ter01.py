"""Exploratory BB-GFX V2 cartographic composition, independent of portraits."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import shutil

from PIL import Image, ImageChops, ImageStat, __version__ as pillow_version
from scripts.portraits.v2.resolver import (
    ResolutionError, _blob, _git, _json_blob, _resource, write_resolved,
)

SIZE = (1024, 1024)
MANIFEST = "scripts/world/v2/manifests/ter01.json"
CATALOGUE = "scripts/world/v2/catalogues/ter01.json"
SOURCE = "assets/world/textures/TER01-A.png"
EXPECTED = {
    "schemaVersion": 1, "pipeline": "BB-GFX-V2", "mode": "exploratory",
    "componentId": "TER01", "variant": "A", "width": 1024, "height": 1024,
    "repeat": 2, "format": "PNG", "modeImage": "RGBA", "opaque": True,
}

R2_MANIFEST = "scripts/world/v2/manifests/ter01-a-r2.json"
R2_CATALOGUE = "scripts/world/v2/catalogues/ter01-a-r2.json"
R2_SOURCE = "assets/world/textures/TER01-A-R2-1024.png"
R2_EXPECTED = dict(EXPECTED, variant="A-R2")
TER02_MANIFEST = "scripts/world/v2/manifests/ter02-a.json"
TER02_CATALOGUE = "scripts/world/v2/catalogues/ter02-a.json"
TER02_SOURCE = "assets/world/textures/TER02-A-1024.png"
TER02_EXPECTED = dict(EXPECTED, componentId="TER02")
TER03_MANIFEST = "scripts/world/v2/manifests/ter03-a.json"
TER03_CATALOGUE = "scripts/world/v2/catalogues/ter03-a.json"
TER03_SOURCE = "assets/world/textures/TER03-A-1024.png"
TER03_EXPECTED = dict(EXPECTED, componentId="TER03")
TER04_MANIFEST = "scripts/world/v2/manifests/ter04-a.json"
TER04_CATALOGUE = "scripts/world/v2/catalogues/ter04-a.json"
TER04_SOURCE = "assets/world/textures/TER04-A-1024.png"
TER04_EXPECTED = dict(EXPECTED, componentId="TER04")


def specification(revision):
    if revision == "R1":
        return MANIFEST, CATALOGUE, SOURCE, EXPECTED
    if revision == "R2":
        return R2_MANIFEST, R2_CATALOGUE, R2_SOURCE, R2_EXPECTED
    if revision == "TER02-A":
        return TER02_MANIFEST, TER02_CATALOGUE, TER02_SOURCE, TER02_EXPECTED
    if revision == "TER03-A":
        return TER03_MANIFEST, TER03_CATALOGUE, TER03_SOURCE, TER03_EXPECTED
    if revision == "TER04-A":
        return TER04_MANIFEST, TER04_CATALOGUE, TER04_SOURCE, TER04_EXPECTED
    raise ValueError("Unsupported terrain revision")


def exact_commit(root, commit):
    if not re.fullmatch(r"[a-f0-9]{40}", commit) or (
        _git(root, "rev-parse", commit + "^{commit}").decode().strip() != commit
    ):
        raise ResolutionError("Exact source commit required")


def load_image(data):
    with Image.open(io.BytesIO(data)) as image:
        if image.format != "PNG" or image.mode != "RGBA" or image.size != SIZE:
            raise ValueError("Expected RGBA PNG 1024x1024")
        image.load()
        if image.getchannel("A").getextrema() != (255, 255):
            raise ValueError("Terrain must be fully opaque")
        return image.copy()


def catalogue_for(root, commit, revision="R1"):
    """Prepare a catalogue from an already committed artistic source."""
    exact_commit(root, commit)
    _, _, source_path, expected = specification(revision)
    data = _blob(root, commit, source_path)
    load_image(data)
    return {
        "schemaVersion": 1, "componentId": expected["componentId"], "variant": expected["variant"],
        "status": "candidate", "source": {
            "path": source_path, "sha256": hashlib.sha256(data).hexdigest(),
        },
    }


def resolve_terrain(root, commit, revision="R1"):
    exact_commit(root, commit)
    manifest_path, catalogue_path, source_path, expected = specification(revision)
    manifest = _json_blob(root, commit, manifest_path)
    if manifest != expected or any(type(manifest[k]) is not type(v) for k, v in expected.items()):
        raise ValueError("Unsupported terrain manifest")
    catalogue = _json_blob(root, commit, catalogue_path)
    if not isinstance(catalogue, dict) or set(catalogue) != {
        "schemaVersion", "componentId", "variant", "status", "source"
    }:
        raise ValueError("Invalid terrain catalogue")
    if type(catalogue["schemaVersion"]) is not int or catalogue["schemaVersion"] != 1 or (
        catalogue["componentId"], catalogue["variant"], catalogue["status"]
    ) != (expected["componentId"], expected["variant"], "candidate"):
        raise ValueError("Catalogue not ready for candidate production")
    source = catalogue["source"]
    if not isinstance(source, dict) or set(source) != {"path", "sha256"} or (
        source["path"] != source_path or not isinstance(source["sha256"], str)
        or not re.fullmatch(r"[a-f0-9]{64}", source["sha256"])
    ):
        raise ValueError("Invalid committed source reference")
    _resource(root, commit, source, "RGBA", SIZE)
    data = _blob(root, commit, source_path)
    return manifest, catalogue, data, load_image(data)


def assemble(image):
    if image.mode != "RGBA" or image.size != SIZE or image.getchannel("A").getextrema() != (255, 255):
        raise ValueError("Invalid opaque terrain")
    mosaic = Image.new("RGBA", (2048, 2048))
    for y in (0, 1024):
        for x in (0, 1024):
            mosaic.paste(image, (x, y))
            if mosaic.crop((x, y, x + 1024, y + 1024)).tobytes() != image.tobytes():
                raise ValueError("Mosaic pixel mismatch")
    return mosaic


def edge_metrics(image):
    rgb = image.convert("RGB")
    horizontal = ImageChops.difference(rgb.crop((0, 0, 1, 1024)), rgb.crop((1023, 0, 1024, 1024)))
    vertical = ImageChops.difference(rgb.crop((0, 0, 1024, 1)), rgb.crop((0, 1023, 1024, 1024)))
    return {
        "leftRightMeanAbsRGB": ImageStat.Stat(horizontal).mean,
        "topBottomMeanAbsRGB": ImageStat.Stat(vertical).mean,
        "interpretation": "Descriptive only; visual seam and repetition review required",
    }


def produce(root, commit, output, revision="R1"):
    manifest_path, catalogue_path, _, _ = specification(revision)
    manifest, catalogue, data, image = resolve_terrain(root, commit, revision)
    mosaic = assemble(image)
    output = Path(output)
    output.mkdir(parents=False, exist_ok=False)
    try:
        # Keep the original PNG bytes, including its metadata.
        (output / "texture.png").write_bytes(data)
        mosaic.save(output / "mosaic.png", format="PNG")
        with Image.open(output / "mosaic.png") as saved:
            saved.load()
            if saved.mode != mosaic.mode or saved.size != mosaic.size or saved.tobytes() != mosaic.tobytes():
                raise ValueError("Saved mosaic mismatch")
        hashes = {name: hashlib.sha256((output / name).read_bytes()).hexdigest()
                  for name in ("texture.png", "mosaic.png")}
        write_resolved({
            "pipeline": "BB-GFX-V2-cartography-exploratory",
            "sourceCommit": commit, "manifestPath": manifest_path, "cataloguePath": catalogue_path,
            "manifest": manifest, "catalogue": catalogue, "pillowVersion": pillow_version,
            "outputsSha256": hashes, "textureSize": list(SIZE), "mosaicSize": list(mosaic.size),
            "quadrantsPixelIdentical": True, "edgeMetrics": edge_metrics(image),
            "technicalStatus": "CANDIDATE_COMPOSED", "artisticStatus": "PENDING_HUMAN",
            "compatibilityStatus": "PENDING", "publicationStatus": "NOT_PUBLISHED",
        }, output / "composition-evidence.json")
    except Exception:
        shutil.rmtree(output)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("prepare", "produce"))
    parser.add_argument("--root", default=".")
    parser.add_argument("--commit", required=True)
    parser.add_argument("--output")
    parser.add_argument("--revision", choices=("R1", "R2", "TER02-A", "TER03-A", "TER04-A"), default="R1")
    args = parser.parse_args()
    if args.command == "prepare":
        if args.output:
            parser.error("prepare writes JSON to stdout")
        print(json.dumps(catalogue_for(args.root, args.commit, args.revision), indent=2))
    else:
        if not args.output:
            parser.error("produce requires --output")
        produce(args.root, args.commit, args.output, args.revision)


if __name__ == "__main__":
    main()
