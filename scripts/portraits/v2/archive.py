"""Portable evidence archives with exact SHA-256 inventory and CRC verification."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import zipfile

class ArchiveError(ValueError):
    pass

INDEX = 'SHA256SUMS.json'

def _safe(name):
    p = PurePosixPath(name)
    return bool(name) and not p.is_absolute() and not any(x in ('', '.', '..') for x in name.split('/')) and '\\' not in name and ':' not in name

def _digest(data):
    return hashlib.sha256(data).hexdigest()

def create_archive(root, target):
    root, target = Path(root), Path(target)
    if root.is_symlink() or not root.is_dir():
        raise ArchiveError('Invalid source directory')
    if target.resolve().is_relative_to(root.resolve()):
        raise ArchiveError('Archive cannot be inside its source')
    files = {}
    for p in sorted(root.rglob('*')):
        if p.is_symlink() or not (p.is_file() or p.is_dir()):
            raise ArchiveError('Nonregular source')
        if p.is_file():
            name = p.relative_to(root).as_posix()
            if not _safe(name) or name == INDEX:
                raise ArchiveError('Invalid archive path')
            files[name] = p
    if not files:
        raise ArchiveError('Empty archive')
    with target.open('xb') as handle:
        try:
            with zipfile.ZipFile(handle, 'w', zipfile.ZIP_DEFLATED) as z:
                hashes = {}
                for name,p in files.items():
                    data = p.read_bytes()
                    hashes[name] = _digest(data)
                    z.writestr(name,data)
                z.writestr(INDEX,json.dumps(hashes,sort_keys=True))
            if verify_archive(target) != hashes or any(_digest(p.read_bytes()) != hashes[n] for n,p in files.items()):
                raise ArchiveError('Source or archive changed')
        except Exception:
            handle.close()
            target.unlink()
            raise
    return hashes

def verify_archive(target):
    try:
        with zipfile.ZipFile(target) as z:
            names = z.namelist()
            if len(names) != len(set(names)) or INDEX not in names or any(not _safe(n) for n in names):
                raise ArchiveError('Unsafe or duplicate archive entries')
            if z.testzip() is not None:
                raise ArchiveError('CRC failure')
            def unique(pairs):
                result = {}
                for k,v in pairs:
                    if k in result:
                        raise ArchiveError('Duplicate inventory key')
                    result[k] = v
                return result
            hashes = json.loads(z.read(INDEX), object_pairs_hook=unique)
            if not isinstance(hashes,dict) or not hashes or set(hashes) != set(names)-{INDEX}:
                raise ArchiveError('Incomplete inventory')
            for n,digest in hashes.items():
                if _digest(z.read(n)) != digest:
                    raise ArchiveError('SHA-256 mismatch: '+n)
            return hashes
    except (OSError, zipfile.BadZipFile, RuntimeError, TypeError, UnicodeError, json.JSONDecodeError) as exc:
        raise ArchiveError('Invalid archive') from exc

def restore_archive(target, output):
    hashes = verify_archive(target)
    output = Path(output)
    output.mkdir()
    with zipfile.ZipFile(target) as z:
        for name,digest in hashes.items():
            data = z.read(name)
            if _digest(data) != digest:
                raise ArchiveError('Archive changed during restore')
            p = output / name
            p.parent.mkdir(parents=True,exist_ok=True)
            with p.open('xb') as handle:
                handle.write(data)
    return hashes
