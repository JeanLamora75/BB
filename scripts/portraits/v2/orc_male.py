"""Orc full-face spike adapter using committed V2 catalogue resources."""
import hashlib
import io
from PIL import Image
from .resolver import _blob, _json_blob, _git
from .lab_cache import open_image, sha256
from .compositor import compose
from .occlusion import Layer
from .ornaments import AnchorProfile, Ornament, compose_ornaments

CAT = "scripts/portraits/v2/catalogues/orc-male-face-v1.json"
GROUPS = {"eyes":"eyes", "noses":"nose", "mouths":"mouth", "tusks":"tusk"}

def load(root):
    commit = _git(root, "rev-parse", "HEAD").decode().strip()
    return commit, _json_blob(root, commit, CAT)

def options(cat):
    result = {g:sorted(c["componentId"].removeprefix("ORC-") for c in cat["components"] if c["categoryId"] == category) for g,category in GROUPS.items()}
    result["tusks"].insert(0,"NONE")
    return result

def render(root, commit, cat, selection):
    pool = options(cat)
    if set(selection) != set(GROUPS) or any(v not in pool[g] for g,v in selection.items()):
        raise ValueError("Selection orc inconnue ou incomplete")
    def read(ref, mode, size):
        data = _blob(root, commit, ref["path"])
        if sha256(data) != ref["sha256"]:
            raise ValueError("Resource hash mismatch: "+ref["path"])
        with open_image(io.BytesIO(data)) as im:
            if im.format != "PNG" or im.mode != mode or im.size != size:
                raise ValueError("Invalid resource: "+ref["path"])
            return im.copy()
    template = cat["templates"][0]
    src = template["source"]
    base = read(src,"RGBA",(src["nativeWidth"],src["nativeHeight"])).resize((512,512),Image.Resampling.LANCZOS)
    items = {c["componentId"]:c for c in cat["components"]}
    def layer(g):
        c = items["ORC-"+selection[g]]
        return Layer(g,c["categoryId"],read(c["layers"][0],"RGBA",(512,512)),read(next(m for m in c["masks"] if m["maskId"]=="support"),"L",(512,512)))
    e,n,b = (selection[g] for g in ("eyes","noses","mouths"))
    order = ("noses","eyes","mouths") if e=="E05" else ("eyes","mouths","noses") if (n,b)==("N03","B01") else ("eyes","noses","mouths")
    context = [layer(g) for g in order]
    if selection["tusks"]=="NONE":
        for item in context:
            _,base=compose(base,[item.image],item.support,"standard-overlay")
        return base
    tusk = layer("tusks")
    a = cat["anchor"][0]
    profile = AnchorProfile(a["templateId"],a["templateRevision"],a["sourceSha256"],a["points"])
    # The pair is one pre-positioned PNG; one supported root identifies it.
    anchor = next((k for k in ("tusk-root-image-left","tusk-root-image-right") if tusk.support.getpixel(tuple(profile.points[k]))),None)
    if anchor is None:
        # Exploratory pre-positioned overlay: no invented anchor or repositioning.
        for item in context:
            _,base=compose(base,[item.image],item.support,"standard-overlay")
        return compose(base,[tusk.image],tusk.support,"standard-overlay")[1]
    chain = (*order,"tusks")
    _,result,_ = compose_ornaments(base,context,[Ornament(tusk,anchor,tuple(profile.points[anchor]))],list(zip(chain,chain[1:])),Image.new("L",(512,512)),profile,(template["templateId"],template["revision"],src["sha256"]))
    return result
