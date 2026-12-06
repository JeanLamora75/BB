"""Session-scoped local resource cache, enabled only by the exploratory Lab."""
from collections import OrderedDict
from contextlib import contextmanager
from contextvars import ContextVar
from functools import wraps
from pathlib import Path
import hashlib
import io
from PIL import Image

LOCAL = "portrait-lab-working-tree"
_active = ContextVar("portrait_lab_cache", default=None)


class LabCache:
    def __init__(self, root):
        self.root = Path(root).resolve()
        self.groups = {}

    def get(self, group, key, factory, limit):
        items = self.groups.setdefault(group, OrderedDict())
        if key in items:
            items.move_to_end(key)
            return items[key]
        value = factory()
        items[key] = value
        if len(items) > limit:
            items.popitem(last=False)
        return value

    def clear(self):
        self.groups.clear()


@contextmanager
def local_session(cache):
    token = _active.set(cache)
    try:
        yield cache
    finally:
        _active.reset(token)


def local_root(root):
    cache = _active.get()
    return cache is not None and Path(root).resolve() == cache.root


def cached(group, key, factory, limit=128):
    cache = _active.get()
    return factory() if cache is None else cache.get(group, key, factory, limit)


def session_cached(func):
    @wraps(func)
    def wrapped(*args, **kwargs):
        return cached("metadata", (func, args, tuple(sorted(kwargs.items()))),
                      lambda: func(*args, **kwargs))
    return wrapped


def local_blob(root, path):
    if not local_root(root):
        raise ValueError("Local resources require a Portrait Lab session")
    base = Path(root).resolve()
    target = (base / path).resolve()
    if not target.is_relative_to(base) or not target.is_file():
        raise ValueError("Ressource locale absente ou invalide : " + path)
    return file_bytes(target)


def file_bytes(path):
    path = Path(path)
    return cached("bytes", path, path.read_bytes, 512)


def sha256(data):
    return cached("sha256", data, lambda: hashlib.sha256(data).hexdigest(), 512)


def open_image(source):
    if _active.get() is None:
        return Image.open(source)
    if isinstance(source, io.BytesIO):
        data = source.getvalue()
        key = ("blob", data)
    else:
        path = Path(source)
        data = file_bytes(path)
        key = ("path", path)

    def decode():
        with Image.open(io.BytesIO(data)) as original:
            image = original.copy()
            image.format = original.format
            return image

    original = cached("images", key, decode, 160)
    image = original.copy()
    image.format = original.format
    return image
