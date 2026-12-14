import base64
import hashlib
import io
import tempfile
import unittest
from unittest.mock import patch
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
            DiskCache(root/"cache",root/"repo")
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

    def test_resilience_matrix(self):
        for level in ("L2","L3"):
            for kind in ("missing","empty","header","key","digest","truncated","body","oversized","wrong_size","wrong_format","empty_alpha","non_rgba"):
                with self.subTest(level=level,kind=kind), tempfile.TemporaryDirectory() as d:
                    root=Path(d).resolve()
                    disk=DiskCache(root/"cache",root/"repo")
                    composer=Fixture()
                    service=PortraitCache(disk,composer,projection)
                    baseline=service.render({},64)
                    key=baseline["compositionHash" if level=="L2" else "renderHash"]
                    path=disk.path(level,key)
                    raw=path.read_bytes()
                    if level=="L2":
                        disk.path("L3",baseline["renderHash"]).unlink()
                    if kind=="missing": path.unlink()
                    elif kind=="empty": path.write_bytes(b"")
                    elif kind=="header": path.write_bytes(b"INVALID!"+raw[8:])
                    elif kind=="key": path.write_bytes(raw[:8]+bytes(32)+raw[40:])
                    elif kind=="digest": path.write_bytes(raw[:40]+bytes(32)+raw[72:])
                    elif kind=="truncated": path.write_bytes(raw[:75])
                    elif kind=="body": path.write_bytes(raw[:-1]+bytes([raw[-1]^1]))
                    elif kind=="oversized": path.write_bytes(raw+bytes(8*1024*1024))
                    else:
                        size=512 if level=="L2" else 64
                        mode="RGB" if kind=="non_rgba" else "RGBA"
                        color=(1,2,3) if mode=="RGB" else (1,2,3,0 if kind=="empty_alpha" else 255)
                        im=Image.new(mode,(size+1,size+1) if kind=="wrong_size" else (size,size),color)
                        out=io.BytesIO()
                        im.save(out,format="WEBP" if kind=="wrong_format" else "PNG")
                        data=out.getvalue()
                        path.write_bytes(raw[:40]+hashlib.sha256(data).digest()+data)
                    self.assertEqual(service.render({},64)["bytes"],baseline["bytes"])
                    self.assertEqual(composer.calls,2 if level=="L2" else 1)

    def test_eviction_matrix(self):
        for level in ("L2","L3"):
            for case in range(10):
                with self.subTest(level=level,case=case), tempfile.TemporaryDirectory() as d:
                    root=Path(d).resolve()
                    disk=DiskCache(root/"cache",root/"repo")
                    size=512 if level=="L2" else 64
                    out=io.BytesIO()
                    Image.new("RGBA",(size,size),(1,2,3,255)).save(out,format="PNG")
                    data=out.getvalue()
                    keys=[format(i+1,"064x") for i in range(3)]
                    # Distinct lock stripes are required to test independent activity.
                    keys=[str(i+1)*64 for i in range(3)]
                    for i,key in enumerate(keys):
                        disk.put(level,key,size,"png",data)
                        os.utime(disk.path(level,key),(100+i*100,100+i*100))
                    other="L3" if level=="L2" else "L2"
                    other_size=64 if other=="L3" else 512
                    buf=io.BytesIO()
                    Image.new("RGBA",(other_size,other_size),(1,2,3,255)).save(buf,format="PNG")
                    disk.put(other,"f"*64,other_size,"png",buf.getvalue())
                    unit=disk.path(level,keys[0]).stat().st_size
                    # Alternate budgets just above and below the high watermark.
                    disk.budget=int(unit*(8 if case%2==0 else 6))
                    if case%2==0:
                        disk.evict()
                        self.assertTrue(all(disk.path(level,k).exists() for k in keys))
                    else:
                        with disk.guard(level,keys[0]):
                            disk.evict()
                            self.assertTrue(disk.path(level,keys[0]).exists())
                        self.assertFalse(disk.path(level,keys[1]).exists())
                    # The other level may have its own budget pressure; never
                    # count it toward the selected level's eviction total.

    def test_dedicated_root_and_atomic_failure(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            permanent=root/"permanent"
            permanent.mkdir()
            custom=permanent/"custom.png"
            custom.write_bytes(b"permanent")
            with self.assertRaises(ValueError):
                DiskCache(permanent,root/"repo")
            with self.assertRaises(ValueError):
                DiskCache(root/"repo"/"cache",root/"repo")
            disk=DiskCache(root/"cache",root/"repo")
            composer=Fixture()
            service=PortraitCache(disk,composer,projection)
            baseline=service.render({},64)
            self.assertEqual(len(list((disk.root/"L3").glob("*/*/*.bbcache"))),1)
            key=baseline["renderHash"]
            path=disk.path("L3",key)
            old=path.read_bytes()
            def failed(src,dst):
                self.assertEqual(path.read_bytes(),old)
                raise OSError("injected replace failure")
            with patch("scripts.portraits.v2.por04_cache.os.replace",side_effect=failed):
                with self.assertRaises(OSError):
                    disk.put("L3",key,64,"png",baseline["bytes"])
            self.assertEqual(path.read_bytes(),old)
            self.assertFalse(list(path.parent.glob(".tmp-*")))
            self.assertEqual(custom.read_bytes(),b"permanent")
            disk.budget=100
            disk.evict()
            self.assertEqual(custom.read_bytes(),b"permanent")

    def test_multikey_and_metrics(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            disk=DiskCache(root/"cache",root/"repo")
            composer=Fixture()
            def keyed(c,request):
                key=hashlib.sha256(str(request["index"]).encode()).hexdigest()
                return {"identityHash":key,"compositionHash":key}
            service=PortraitCache(disk,composer,keyed)
            def run(i):
                return service.render({"index":i%5},64 if i%2 else 128)
            with ThreadPoolExecutor(max_workers=12) as pool:
                results=list(pool.map(run,range(100)))
            self.assertEqual(composer.calls,5)
            self.assertEqual(len({r["renderHash"] for r in results}),10)
            self.assertEqual(disk.metrics["regenerations"],5)
            self.assertEqual(disk.metrics["writes"],15)
            self.assertEqual(disk.metrics["reused"],90)
            self.assertEqual(disk.metrics["errors"],0)
            with self.assertRaises(ValueError):
                service.render({"index":0},17)
            self.assertEqual(disk.metrics["errors"],1)

    def test_unsafe_files(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            disk=DiskCache(root/"cache",root/"repo")
            data=io.BytesIO()
            Image.new("RGBA",(64,64),(1,2,3,255)).save(data,format="PNG")
            key="a"*64
            path=disk.path("L3",key)
            permanent=root/"custom.png"
            permanent.write_bytes(data.getvalue())
            os.link(permanent,path)
            for op in (lambda:disk.get("L3",key,64,"png"),lambda:disk.put("L3",key,64,"png",data.getvalue())):
                with self.assertRaises(ValueError): op()
            path.unlink()
            try:
                path.symlink_to(permanent)
            except OSError:
                # Windows runners may prohibit symlink creation; junction test
                # below exercises directory redirects independently.
                if os.name!="nt": raise
            else:
                with self.assertRaises(ValueError): disk.get("L3",key,64,"png")
                with self.assertRaises(ValueError): disk.put("L3",key,64,"png",data.getvalue())
                path.unlink()
            target=root/"external"
            target.mkdir()
            linked=disk.root/"L2"
            if os.name=="nt":
                import subprocess
                subprocess.run(["cmd","/c","mklink","/J",str(linked),str(target)],check=True,capture_output=True)
            else:
                linked.symlink_to(target,target_is_directory=True)
            try:
                with self.assertRaises(ValueError): disk.path("L2",key)
            finally:
                if os.name=="nt": linked.rmdir()
                else: linked.unlink()
            self.assertEqual(permanent.read_bytes(),data.getvalue())

    def test_exact_eviction_thresholds(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            disk=DiskCache(root/"cache",root/"repo")
            out=io.BytesIO()
            Image.new("RGBA",(64,64),(1,2,3,255)).save(out,format="PNG")
            keys=[str(i)*64 for i in range(1,7)]
            for i,k in enumerate(keys):
                disk.put("L3",k,64,"png",out.getvalue())
                os.utime(disk.path("L3",k),(100+i*100,100+i*100))
            unit=disk.path("L3",keys[0]).stat().st_size
            disk.budget=14*unit
            disk.evict()
            self.assertEqual(disk.metrics["evicted"],0)
            disk.budget=12*unit
            disk.evict()
            remaining=[k for k in keys if disk.path("L3",k).exists()]
            self.assertEqual(remaining,keys[2:])
            self.assertLessEqual(len(remaining)*unit,disk.budget*.5*disk.low)
            self.assertEqual(disk.metrics["evictedBytes"],2*unit)

    def test_weighted_eviction_and_independence(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d).resolve()
            disk=DiskCache(root/"cache",root/"repo")
            import random
            rng=random.Random(44)
            small=io.BytesIO()
            large=io.BytesIO()
            master=io.BytesIO()
            Image.new("RGBA",(64,64),(1,2,3,255)).save(small,format="PNG")
            Image.frombytes("RGBA",(64,64),rng.randbytes(64*64*4)).save(large,format="PNG")
            Image.new("RGBA",(512,512),(1,2,3,255)).save(master,format="PNG")
            disk.put("L3","a"*64,64,"png",small.getvalue())
            disk.put("L3","b"*64,64,"png",large.getvalue())
            disk.put("L2","c"*64,512,"png",master.getvalue())
            old=disk.path("L3","a"*64)
            big=disk.path("L3","b"*64)
            other=disk.path("L2","c"*64)
            now=time.time()
            os.utime(old,(now-200,now-200))
            os.utime(big,(now-100,now-100))
            self.assertGreater(big.stat().st_size,2*old.stat().st_size)
            disk.budget=2*big.stat().st_size
            disk.evict()
            self.assertTrue(old.exists())
            self.assertFalse(big.exists())
            self.assertTrue(other.exists())
            self.assertEqual(disk.metrics["evicted"],1)
            self.assertLessEqual(old.stat().st_size+other.stat().st_size,disk.budget)

if __name__=="__main__":
    unittest.main()
