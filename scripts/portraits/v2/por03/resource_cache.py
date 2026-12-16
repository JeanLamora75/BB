"""Conservative private LRU for native V2 resource sessions."""
from collections import OrderedDict
import sys
import time
from PIL import Image
from ..lab_cache import LabCache
from ..por01.bundle import digest, local_bytes
from pathlib import Path

def weight(value, seen=None):
    seen = set() if seen is None else seen
    if id(value) in seen:
        return 0
    seen.add(id(value))
    size = sys.getsizeof(value)
    if isinstance(value, Image.Image):
        return size + value.width * value.height * (1 if value.mode in ("L", "P") else 4)
    if isinstance(value, dict):
        return size + sum(weight(k, seen)+weight(v, seen) for k,v in value.items())
    if isinstance(value, (tuple,list,set,frozenset)):
        return size + sum(weight(v, seen) for v in value)
    return size

class ResourceCache(LabCache):
    def __init__(self, root, budget=128*1024*1024):
        super().__init__(root)
        self.budget = budget
        self.entries = OrderedDict()
        self.raw_entries = OrderedDict()
        self.bytes = self.hits = self.misses = 0
        self.profile = {}
        self.paths = {}
        self.verified = {}
        self.manifest = None

    def bind_manifest(self, manifest):
        self.clear()
        self.manifest = dict(manifest['resources'])

    def get(self, group, key, factory, limit):
        # Verified immutable bytes already resident need no repeated path processing.
        if group == 'bytes' and self.manifest is not None and (group,key) not in self.entries:
            path = Path(key)
            if not path.is_absolute():
                path = self.root / path
            try:
                relative = path.relative_to(self.root).as_posix()
                if '..' in Path(relative).parts:
                    raise ValueError('RESOURCE_OUTSIDE_ROOT')
            except ValueError as exc:
                raise ValueError('RESOURCE_OUTSIDE_ROOT') from exc
            expected = self.manifest.get(relative)
            if expected is not None:
                def verified_read():
                    data = local_bytes(self.root, relative)
                    if digest(data) != expected:
                        raise ValueError('RESOURCE_DIGEST_MISMATCH:'+relative)
                    return data
                factory = verified_read
        start = time.perf_counter()
        stats = self.profile.setdefault(group, {"hits":0,"misses":0,"ms":0.0,"evictions":0})
        try:
            return self._get(group,key,factory,stats)
        finally:
            stats["ms"] += (time.perf_counter()-start)*1000

    def _get(self, group, key, factory, stats):
        token = (group,key)
        if token in self.entries:
            self.hits += 1
            stats["hits"] += 1
            self.entries.move_to_end(token)
            if token in self.raw_entries:
                self.raw_entries.move_to_end(token)
            return self.entries[token][0]
        self.misses += 1
        stats["misses"] += 1
        value = factory()
        cost = weight(token)+weight(value)+256
        if cost <= self.budget:
            while self.entries and self.bytes + cost > self.budget:
                # Retain expensive decoded images over cheap raw bytes and digests.
                victim = next(iter(self.raw_entries), None)
                if victim is None:
                    victim, (_, old) = self.entries.popitem(last=False)
                else:
                    _, old = self.entries.pop(victim)
                self.raw_entries.pop(victim,None)
                self.bytes -= old
                stats["evictions"] += 1
            self.entries[token] = (value,cost)
            if group in ('bytes','sha256'):
                self.raw_entries[token] = None
            self.bytes += cost
        return value

    def clear(self):
        self.entries.clear()
        self.raw_entries.clear()
        self.paths.clear()
        self.verified.clear()
        self.bytes = 0
