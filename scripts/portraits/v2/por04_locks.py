"""Bounded striped OS locks; process death releases kernel ownership."""
import contextlib
import os
import time
import stat
from pathlib import Path

@contextlib.contextmanager
def lock(root, level, key, timeout=30):
    folder = Path(root) / ".locks"
    folder.mkdir(exist_ok=True)
    if folder.is_symlink() or folder.resolve()!=folder:
        raise ValueError("UNSAFE_LOCK_DIRECTORY")
    path = folder / (level + "-" + key[:3] + ".lock")
    if path.is_symlink():
        raise ValueError("UNSAFE_LOCK_PATH")
    fd = os.open(path, os.O_CREAT | os.O_RDWR | getattr(os,"O_NOFOLLOW",0), 0o600)
    acquired = False
    try:
        s = os.fstat(fd)
        if not stat.S_ISREG(s.st_mode) or s.st_nlink!=1:
            raise ValueError("UNSAFE_LOCK_FILE")
        if s.st_size==0:
            os.write(fd,b"0")
        until = time.monotonic()+timeout
        while True:
            try:
                os.lseek(fd,0,os.SEEK_SET)
                if os.name=="nt":
                    import msvcrt
                    msvcrt.locking(fd,msvcrt.LK_NBLCK,1)
                else:
                    import fcntl
                    fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
                acquired=True
                break
            except OSError:
                if time.monotonic()>=until:
                    raise TimeoutError("CACHE_LOCK_TIMEOUT")
                time.sleep(.01)
        yield
    finally:
        if acquired:
            os.lseek(fd,0,os.SEEK_SET)
            if os.name=="nt":
                import msvcrt
                msvcrt.locking(fd,msvcrt.LK_UNLCK,1)
            else:
                import fcntl
                fcntl.flock(fd,fcntl.LOCK_UN)
        os.close(fd)
