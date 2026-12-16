"""Worker-local memoization of pure native transforms, without changing native sources."""
from contextlib import contextmanager, ExitStack
from unittest.mock import patch
from PIL import Image
from hashlib import sha256
from .. import palette, lab_chromatic, dwarf_male, elf_male, elf_skin, lab_context, portrait_lab

def freeze(value):
    # Preserve types so invalid native inputs cannot alias a validated cache entry.
    if isinstance(value, Image.Image):
        return ("image",value.mode,value.size,sha256(value.tobytes()).digest())
    if type(value) is dict:
        return ("dict",tuple(sorted((freeze(k),freeze(v)) for k,v in value.items())))
    if type(value) in (tuple,list):
        return (type(value).__name__,tuple(freeze(v) for v in value))
    if type(value) in (set,frozenset):
        return (type(value).__name__,tuple(sorted(freeze(v) for v in value)))
    if type(value) in (str,int,float,bool,type(None)):
        return (type(value).__name__,value)
    raise TypeError("Unsupported chromatic cache input")

def memoize(cache, function):
    def wrapped(*args, **kwargs):
        try:
            key=(function.__name__,freeze(args),freeze(kwargs))
        except (TypeError,ValueError):
            return function(*args,**kwargs)
        result=cache.get("chromatic",key,lambda:function(*args,**kwargs),128)
        return result.copy()
    return wrapped

@contextmanager
def chromatic_session(cache):
    # POR03 workers render sequentially in private processes. Always restore
    # native module bindings even when a render raises.
    recolor=memoize(cache,palette.recolor)
    tint=memoize(cache,lab_chromatic.tint)
    with ExitStack() as stack:
        for module in (dwarf_male,elf_male,elf_skin):
            stack.enter_context(patch.object(module,"recolor",recolor))
        for module in (dwarf_male,elf_male,lab_context,portrait_lab):
            stack.enter_context(patch.object(module,"tint",tint))
        yield
