"""Local regenerable portrait cache. No business persistence."""
import base64
import hashlib
import io
import os
import stat
import threading
import time
import re
from .por04_locks import lock
import tempfile
from pathlib import Path
from PIL import Image, features, __version__ as pillow_version
from .por04_hashes import checked_hash, render_hash

MAGIC = b"BBPOR04\x00"
MAX_ENTRY = 8 * 1024 * 1024

def sha(data):
    return hashlib.sha256(data).digest()

def validate(data, size, fmt):
    with Image.open(io.BytesIO(data)) as im:
        if im.format != fmt.upper() or im.size != (size,size):
            raise ValueError("INVALID_CACHE_IMAGE")
        im.load()
        if im.mode != "RGBA" and not (fmt == "webp" and im.mode == "RGB"):
            raise ValueError("INVALID_CACHE_MODE")
        if not im.convert("RGBA").getchannel("A").getbbox():
            raise ValueError("EMPTY_ALPHA")

class DiskCache:
    def __init__(self, root, repository, budget=10_000_000_000, high=.90, low=.75):
        root, repository = Path(root), Path(repository).resolve()
        if not root.is_absolute():
            raise ValueError("ABSOLUTE_CACHE_ROOT_REQUIRED")
        self.root = root.resolve()
        if self.root != root or self.root == repository or repository in self.root.parents or self.root in repository.parents:
            raise ValueError("CACHE_MUST_BE_OUTSIDE_REPOSITORY")
        self.root.mkdir(parents=True, exist_ok=True)
        marker = self.root / ".bb-portrait-cache-v1"
        if not marker.exists():
            if any(self.root.iterdir()):
                raise ValueError("CACHE_ROOT_NOT_DEDICATED")
            try:
                with marker.open("x", encoding="ascii") as f:
                    f.write("BB-POR04-v1")
            except FileExistsError:
                pass
        if marker.is_symlink() or marker.read_text(encoding="ascii") != "BB-POR04-v1":
            raise ValueError("INVALID_CACHE_ROOT_MARKER")
        if type(budget) is not int or budget<=0 or not 0<low<high<1:
            raise ValueError("INVALID_CACHE_BUDGET")
        self.budget,self.high,self.low=budget,high,low
        self.metrics = {"hits":0,"misses":0,"corrupt":0,"writes":0,"evicted":0,"evictedBytes":0,"regenerations":0,"errors":0,"reused":0}

    def guard(self, level, key, timeout=30):
        checked_hash(key)
        if level not in ("L2","L3"):
            raise ValueError("INVALID_CACHE_LEVEL")
        return lock(self.root,level,key,timeout)

    def evict(self):
        if self.root.resolve()!=self.root:
            raise ValueError("UNSAFE_CACHE_ROOT")
        for level,share in (("L2",.5),("L3",.5)):
            entries=[]
            for path in (self.root/level).glob("*/*/*.bbcache"):
                try:
                    key=path.stem
                    if path!=self.path(level,key) or path.is_symlink():
                        continue
                    s=path.lstat()
                    if stat.S_ISREG(s.st_mode) and s.st_nlink==1:
                        entries.append((s.st_mtime,s.st_size,path,key))
                except (OSError,ValueError):
                    continue
            total=sum(e[1] for e in entries)
            if total<=self.budget*share*self.high:
                continue
            now=time.time()
            entries.sort(key=lambda e: (max(0,now-e[0])*max(1,e[1]),e[2].name),reverse=True)
            for mtime,size,path,key in entries:
                if total<=self.budget*share*self.low:
                    break
                try:
                    with self.guard(level,key,0):
                        s=path.lstat()
                        if not stat.S_ISREG(s.st_mode) or s.st_nlink!=1 or s.st_size!=size or s.st_mtime!=mtime:
                            continue
                        path.unlink()
                        total-=size
                        self.metrics["evicted"]+=1
                        self.metrics["evictedBytes"]+=size
                except (TimeoutError,FileNotFoundError,PermissionError):
                    continue

    def recover(self, older_than=3600):
        for level in ("L2","L3"):
            for path in (self.root/level).glob("*/*/.tmp-*"):
                match=re.fullmatch(r"\.tmp-([0-9a-f]{64})-.+",path.name)
                if not match:
                    continue
                key=match[1]
                try:
                    with self.guard(level,key,0):
                        s=path.lstat()
                        if path.parent==self.path(level,key).parent and stat.S_ISREG(s.st_mode) and s.st_nlink==1 and time.time()-s.st_mtime>older_than:
                            path.unlink()
                except (TimeoutError,FileNotFoundError,PermissionError):
                    continue

    def path(self, level, key):
        checked_hash(key)
        if level not in ("L2","L3"):
            raise ValueError("INVALID_CACHE_LEVEL")
        current = self.root
        if current.resolve()!=current or current.is_symlink():
            raise ValueError("UNSAFE_CACHE_ROOT")
        for part in (level, key[:2], key[2:4]):
            current = current / part
            if current.is_symlink():
                raise ValueError("SYMLINK_FORBIDDEN")
            current.mkdir(exist_ok=True)
            if current.resolve() != current:
                raise ValueError("UNSAFE_CACHE_PATH")
        return current / (key + ".bbcache")

    @staticmethod
    def check_file(path):
        try:
            s=path.lstat()
        except FileNotFoundError:
            return
        if not stat.S_ISREG(s.st_mode) or s.st_nlink!=1 or path.resolve()!=path:
            raise ValueError("UNSAFE_CACHE_FILE")

    def get(self, level, key, size, fmt):
        path = self.path(level,key)
        self.check_file(path)
        try:
            fd=os.open(path,os.O_RDONLY|getattr(os,"O_NOFOLLOW",0)|getattr(os,"O_NONBLOCK",0))
            with os.fdopen(fd,"rb") as f:
                s=os.fstat(f.fileno())
                if not stat.S_ISREG(s.st_mode) or s.st_nlink!=1:
                    raise ValueError("UNSAFE_CACHE_FILE")
                raw = f.read(MAX_ENTRY+1)
        except FileNotFoundError:
            self.metrics["misses"] += 1
            return None
        try:
            if len(raw)>MAX_ENTRY or raw[:8]!=MAGIC or raw[8:40]!=bytes.fromhex(key):
                raise ValueError("INVALID_CACHE_HEADER")
            data = raw[72:]
            if sha(data)!=raw[40:72]:
                raise ValueError("CACHE_DIGEST_MISMATCH")
            validate(data,size,fmt)
        except (ValueError,OSError,EOFError,SyntaxError):
            self.metrics["corrupt"] += 1
            self.metrics["misses"] += 1
            return None
        if os.utime in os.supports_follow_symlinks:
            os.utime(path,None,follow_symlinks=False)
        else:
            before=path.lstat()
            if not stat.S_ISREG(before.st_mode) or before.st_nlink!=1 or path.resolve()!=path:
                raise ValueError("UNSAFE_CACHE_FILE")
            os.utime(path,None)
        self.metrics["hits"] += 1
        return data

    def put(self, level, key, size, fmt, data):
        validate(data,size,fmt)
        payload = MAGIC + bytes.fromhex(checked_hash(key)) + sha(data) + data
        if len(payload)>MAX_ENTRY:
            raise ValueError("CACHE_ENTRY_TOO_LARGE")
        path = self.path(level,key)
        self.check_file(path)
        fd, tmp = tempfile.mkstemp(prefix=".tmp-"+key+"-",dir=path.parent)
        try:
            with os.fdopen(fd,"wb") as f:
                f.write(payload)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp,path)
            self.metrics["writes"] += 1
        finally:
            Path(tmp).unlink(missing_ok=True)
        return data

def encoder_options(fmt, profile):
    if fmt == "png" and profile == "lossless":
        return {"format":"PNG","compress_level":6,"optimize":False}
    if fmt == "webp" and profile in ("lossless","Q85","Q75"):
        return {"format":"WEBP","lossless":profile=="lossless",
                "quality":100 if profile=="lossless" else int(profile[1:]),
                "method":4,"exact":True}
    raise ValueError("INVALID_ENCODER_PROFILE")

class PortraitCache:
    def __init__(self, disk, composer, projection=None):
        if projection is None:
            from .por04_projection import project
            projection = project
        self.disk, self.composer, self.project = disk, composer, projection
        self.composer_lock=threading.RLock()

    def master(self, request, keys):
        key = keys["compositionHash"]
        with self.disk.guard("L2",key):
            return self._master_locked(request,key)

    def _master_locked(self,request,key):
        data = self.disk.get("L2",key,512,"png")
        if data is None:
            self.disk.metrics["regenerations"] += 1
            with self.composer_lock:
                result = self.composer.compose(request)
            if not result.get("ok"):
                raise ValueError("COMPOSITION_FAILED")
            data = base64.b64decode(result["png"],validate=True)
            if sha(data).hex()!=result["metrics"]["pngSha256"]:
                raise ValueError("COMPOSITION_DIGEST_MISMATCH")
            self.disk.put("L2",key,512,"png",data)
        return data

    def render(self, request, size=512, fmt="png", profile="lossless"):
        try:
            return self._render(request,size,fmt,profile)
        except Exception:
            self.disk.metrics["errors"] += 1
            raise

    def _render(self,request,size,fmt,profile):
        if type(size) is not int or size not in (64,128,256,512):
            raise ValueError("INVALID_SIZE")
        options = encoder_options(fmt,profile)
        with self.composer_lock:
            keys = self.project(self.composer,request)
        c = keys["compositionHash"]
        encoder = {"options":options,"pillow":pillow_version,
                   "webp":features.version("webp"),"zlib":features.version("zlib"),
                   "resampling":"LANCZOS-v1"}
        r = render_hash(c,size,fmt,encoder)
        with self.disk.guard("L3",r):
            data = self._variant_locked(request,keys,r,size,fmt,options)
        self.disk.evict()
        return {**keys,"renderHash":r,"bytes":data}

    def _variant_locked(self,request,keys,r,size,fmt,options):
        data = self.disk.get("L3",r,size,fmt)
        if data is None:
            master = self.master(request,keys)
            if size==512 and fmt=="png":
                data = master
            else:
                with Image.open(io.BytesIO(master)) as im:
                    im.load()
                    if size!=512:
                        im=im.resize((size,size),Image.Resampling.LANCZOS)
                    out=io.BytesIO()
                    im.save(out,**options)
                    data=out.getvalue()
            self.disk.put("L3",r,size,fmt,data)
        else:
            self.disk.metrics["reused"] += 1
        return data
