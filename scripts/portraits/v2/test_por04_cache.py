import base64
import hashlib
import io
import tempfile
import unittest
import os
import multiprocessing as mp
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
from scripts.portraits.v2.por04_cache import DiskCache, PortraitCache

class Fixture:
    calls=0
    def compose(self,request):
        self.calls+=1
        out=io.BytesIO()
        Image.new("RGBA",(512,512),(45,60,90,255)).save(out,format="PNG")
        data=out.getvalue()
        return {"ok":True,"png":base64.b64encode(data).decode(),
                "metrics":{"pngSha256":hashlib.sha256(data).hexdigest()}}

def projection(composer,request):
    if request.get("portrait_path") is not None:
        raise ValueError("CUSTOM_PORTRAIT_PROTECTED")
    return {"identityHash":"a"*64,"compositionHash":"b"*64}

def process_render(root, queue):
    try:
        root=Path(root)
        disk=DiskCache(root/"cache",root/"repo")
        composer=Fixture()
        result=PortraitCache(disk,composer,projection).render({},64)
        queue.put((composer.calls,hashlib.sha256(result["bytes"]).hexdigest()))
    except Exception as exc:
        queue.put(("error",repr(exc)))

def hold_lock(root,ready):
    disk=DiskCache(Path(root)/"cache",Path(root)/"repo")
    with disk.guard("L2","d"*64):
        ready.set()
        time.sleep(120)

class CacheTests(unittest.TestCase):
    def test_interprocess(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            ctx=mp.get_context("spawn")
            queue=ctx.Queue()
            processes=[ctx.Process(target=process_render,args=(str(root),queue)) for _ in range(4)]
            try:
                for p in processes: p.start()
                results=[queue.get(timeout=60) for _ in processes]
                for p in processes:
                    p.join(15)
                    self.assertEqual(p.exitcode,0)
                self.assertEqual(sum(r[0] for r in results),1)
                self.assertEqual(len({r[1] for r in results}),1)
            finally:
                for p in processes:
                    if p.is_alive(): p.kill()
                    p.join()
                queue.close()
            ready=ctx.Event()
            p=ctx.Process(target=hold_lock,args=(str(root),ready))
            p.start()
            try:
                self.assertTrue(ready.wait(30))
                disk=DiskCache(root/"cache",root/"repo")
                with self.assertRaises(TimeoutError):
                    with disk.guard("L2","d"*64,0): pass
            finally:
                p.kill()
                p.join(15)
            with disk.guard("L2","d"*64,5): pass


    def test_variants_and_recovery(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            disk=DiskCache(root/"cache",root/"repo")
            composer=Fixture()
            cache=PortraitCache(disk,composer,projection)
            keys=set()
            for size in (64,128,256,512):
                for fmt,profile in (("png","lossless"),("webp","lossless"),("webp","Q85"),("webp","Q75")):
                    result=cache.render({},size,fmt,profile)
                    keys.add(result["renderHash"])
                    self.assertEqual(result,cache.render({},size,fmt,profile))
            self.assertEqual(len(keys),16)
            self.assertEqual(composer.calls,1)
            disk.path("L2","b"*64).write_bytes(b"corrupt")
            for key in keys:
                disk.path("L3",key).unlink()
            cache.render({},64)
            self.assertEqual(composer.calls,2)
            self.assertEqual(disk.metrics["corrupt"],1)
            with self.assertRaises(ValueError):
                cache.render({"portrait_path":"custom.png"})
            with self.assertRaises(ValueError):
                disk.path("L2","../bad")

    def test_single_flight_and_eviction(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            disk=DiskCache(root/"cache",root/"repo")
            composer=Fixture()
            cache=PortraitCache(disk,composer,projection)
            with ThreadPoolExecutor(max_workers=12) as pool:
                results=list(pool.map(lambda _:cache.render({},64),range(100)))
            self.assertEqual(composer.calls,1)
            self.assertTrue(all(r==results[0] for r in results))
            key=results[0]["renderHash"]
            path=disk.path("L3",key)
            disk.budget=100
            with disk.guard("L3",key):
                disk.evict()
                self.assertTrue(path.exists())
            disk.evict()
            self.assertFalse(path.exists())
            self.assertGreater(disk.metrics["evicted"],0)

    def test_recover(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            disk=DiskCache(root/"cache",root/"repo")
            key="c"*64
            path=disk.path("L2",key).parent/(".tmp-"+key+"-abandoned")
            path.write_bytes(b"partial")
            os.utime(path,(1,1))
            with disk.guard("L2",key):
                disk.recover()
                self.assertTrue(path.exists())
            disk.recover()
            self.assertFalse(path.exists())

if __name__=="__main__":
    unittest.main()
