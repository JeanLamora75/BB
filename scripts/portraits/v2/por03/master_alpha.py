"""Apply only explicitly approved, content-addressed silhouette resources."""
from pathlib import Path
import io
from PIL import Image, ImageChops
from ..por01.bundle import local_bytes, digest

class AlphaError(ValueError):
    pass

def apply_master_alpha(root, image, template, manifest, silhouette=None):
    if image.mode != "RGBA" or image.size != (512,512):
        raise AlphaError("INVALID_MASTER")
    lo, hi = image.getchannel("A").getextrema()
    if hi == 0:
        raise AlphaError("EMPTY_MASTER")
    if silhouette is None:
        if lo == 0:
            return image
        raise AlphaError("APPROVED_SILHOUETTE_REQUIRED")
    if silhouette.get("status") != "approved" or silhouette.get("template") != template:
        raise AlphaError("SILHOUETTE_NOT_APPROVED")
    path = silhouette["path"]
    expected = manifest["resources"].get(path)
    if not expected or expected != silhouette["sha256"]:
        raise AlphaError("SILHOUETTE_NOT_FROZEN")
    data = local_bytes(Path(root),path)
    if digest(data) != expected:
        raise AlphaError("SILHOUETTE_DIGEST_MISMATCH")
    with Image.open(io.BytesIO(data)) as mask:
        mask.load()
        if mask.format != "PNG" or mask.mode != "L" or mask.size != image.size:
            raise AlphaError("INVALID_SILHOUETTE")
        alpha = ImageChops.multiply(image.getchannel("A"),mask)
    if alpha.getextrema()[0] != 0 or alpha.getextrema()[1] == 0:
        raise AlphaError("INVALID_MASTER_ALPHA")
    output = image.copy()
    output.putalpha(alpha)
    return output
