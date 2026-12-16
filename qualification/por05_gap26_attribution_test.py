import unittest
from contextlib import contextmanager
from scripts.portraits.v2.por05_bridge import AttributedDisk, attributed, DependencyFailure

class Boundaries(unittest.TestCase):
    def check(self, fn, dep, code):
        with self.assertRaises(DependencyFailure) as ctx:
            fn()
        self.assertEqual((ctx.exception.dependency,ctx.exception.code),(dep,code))
    def test_phase_attribution(self):
        def fail(exc):
            raise exc
        for exc,code in [(OSError("private"),"RENDER_FAILED"),(TimeoutError(),"SERVICE_BUSY"),(FileNotFoundError(),"RESOURCE_UNAVAILABLE")]:
            self.check(lambda: attributed("python",fail,exc),"python",code)
        class Disk:
            def get(self): raise OSError("private")
            @contextmanager
            def guard(self):
                yield
            @contextmanager
            def busy(self):
                raise TimeoutError()
                yield
        d=AttributedDisk(Disk())
        self.check(lambda:d.get(),"cache","CACHE_UNAVAILABLE")
        def body():
            with d.guard(): raise OSError("private")
        self.check(lambda:attributed("python",body),"python","RENDER_FAILED")
        def nested():
            with d.guard(): d.get()
        self.check(lambda:attributed("python",nested),"cache","CACHE_UNAVAILABLE")
    def test_lock_failure(self):
        class Disk:
            @contextmanager
            def guard(self):
                raise TimeoutError()
                yield
        def body():
            with AttributedDisk(Disk()).guard(): pass
        self.check(body,"cache","SERVICE_BUSY")

if __name__=="__main__": unittest.main()
