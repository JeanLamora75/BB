"""Memoize the expensive native square base resize without altering its algorithm."""
from contextlib import contextmanager
from unittest.mock import patch
from PIL import Image
from hashlib import sha256

@contextmanager
def resize_session(cache):
    original=Image.Image.resize
    def resize(image,size,resample=None,box=None,reducing_gap=None):
        # Limit the optimization to the repeated full-size native base templates.
        if (image.mode!="RGBA" or image.width!=image.height or image.width<=512
                or tuple(size)!=(512,512) or resample!=Image.Resampling.LANCZOS
                or box is not None or reducing_gap is not None):
            return original(image,size,resample,box,reducing_gap)
        key=(image.mode,image.size,sha256(image.tobytes()).digest(),tuple(size),int(resample))
        value=cache.get("base_resize",key,lambda:original(image,size,resample,box,reducing_gap),16)
        return value.copy()
    with patch.object(Image.Image,"resize",resize):
        yield
