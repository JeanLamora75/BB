"""POR02: autonomous configuration generation, no renderer or persistence."""
import json
import random
import secrets
from copy import deepcopy
from pathlib import Path
from math import isfinite
from ..por01.bundle import canonical, digest, local_bytes, runtime_resources
from ..por01.engine_revision import engine_identity, validate_engine
from ..por01.validation import validate_player
from ..por01.graphics import PreparedGraphics
from ..por01.compatibility import entries, config_parts

VERSION = "por02-random-v1"
EVIDENCE_VERSION = "por02-exact-native-v1"
DEFAULT_POLICY = {"id":"qualification-provisional-v1","optional":{},"defaultOptional":0.5,
                  "scar":0.15,"tattoo":0.1,"skinWeights":{},"irisWeights":{},"maxRetries":8}
ARCHIVE = "docs/architecture/por01/bundle"
CAT = "2880c4bd8b7d5d1b4037b839682f882cd72cad9ada6a84f66e3059d6f8b524f2"
MAN = "cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6"

def ref(o):
    return {k:o[k] for k in ("id","revision")}

def morphology(config):
    # Comparison only, not a POR04 fingerprint, and not perceptual diversity.
    return canonical({k:config[k] for k in ("template","components","palettes","markings")})

def failure(code, **details):
    return {"ok":False,"config":None,"diagnostics":[{"code":code,**details}],"attempts":0}

def policy_checked(policy):
    p = deepcopy(DEFAULT_POLICY if policy is None else policy)
    if set(p)!=set(DEFAULT_POLICY) or not isinstance(p["id"],str) or not p["id"]:
        raise ValueError("INVALID_POLICY")
    def number(x):
        return isinstance(x,(int,float)) and not isinstance(x,bool) and isfinite(x)
    for x in [p["defaultOptional"],p["scar"],p["tattoo"],*p["optional"].values()]:
        if not number(x) or not 0<=x<=1: raise ValueError("INVALID_PROBABILITY")
    for group in ("skinWeights","irisWeights"):
        for x in p[group].values():
            if not number(x) or x<0: raise ValueError("INVALID_WEIGHT")
    if type(p["maxRetries"]) is not int or not 0<=p["maxRetries"]<=100:
        raise ValueError("INVALID_RETRY_LIMIT")
    return p

class Generator:
    def __init__(self,root,catalogue_sha=CAT,manifest_sha=MAN, *, _verified_manifest=None):
        self.root=Path(root)
        def load(kind,sha):
            if len(sha)!=64 or any(x not in "0123456789abcdef" for x in sha):
                raise ValueError("INVALID_ARCHIVE_REFERENCE")
            data=local_bytes(self.root,f"{ARCHIVE}/{kind}-{sha}.json")
            if digest(data)!=sha: raise ValueError("ARCHIVE_DIGEST_MISMATCH")
            return json.loads(data)
        self.catalogue=load("catalogue",catalogue_sha)
        self.manifest=load("manifest",manifest_sha)
        if self.catalogue["resourceManifestSha256"]!=manifest_sha or self.catalogue["assetCommit"]!=self.manifest["assetCommit"]:
            raise ValueError("MANIFEST_MISMATCH")
        # Verify the frozen resource snapshot once at construction, not 1660 files per draw.
        # Only the private persistent Studio worker passes its own already
        # verified, unchanged manifest. All standalone callers hash resources.
        if _verified_manifest is None or self.manifest != _verified_manifest:
            for path,sha in runtime_resources(self.manifest).items():
                if digest(local_bytes(self.root,path))!=sha: raise ValueError("RESOURCE_DIGEST_MISMATCH:"+path)
        self.provenance={"catalogueId":self.catalogue["catalogueId"],"catalogueVersion":self.catalogue["catalogueVersion"],
                         "catalogueSha256":catalogue_sha,"resourceManifestSha256":manifest_sha,
                         "assetCommit":self.manifest["assetCommit"],**engine_identity(self.manifest)}

    def _prepared(self):
        # Rebuild if the caller replaces the snapshot (including isolated test fixtures).
        key=(id(self.catalogue),id(self.manifest))
        if getattr(self,"_prepared_key",None)!=key:
            self._graphics=PreparedGraphics(self.catalogue,self.manifest,self.root)
            self._engine=engine_identity(self.manifest)
            self._prepared_key=key
            self._prepared_sources=(self.catalogue,self.manifest)
        return self._graphics,self._engine

    def generate(self,species,gender,*,mode="production",seed=None,policy=None,team=(),existing=None):
        if existing is not None: return failure("EXISTING_CONFIGURATION")
        if mode not in ("production","qualification"): return failure("INVALID_MODE")
        if species not in ("human","orc","elf","dwarf") or gender not in ("male","female"):
            return failure("INVALID_IDENTITY")
        rows=[r for r in self.catalogue["species"] if (r["speciesId"],r["gender"])==(species,gender)]
        if len(rows)!=1 or rows[0]["status"]=="unavailable": return failure("CATALOGUE_UNAVAILABLE")
        row=rows[0]
        if mode=="production" and row["status"]!="homologated": return failure("NOT_HOMOLOGATED")
        try:
            p=policy_checked(policy)
            if "compatibility" in row and p != DEFAULT_POLICY:
                raise ValueError("CUSTOM_POLICY_NOT_SUPPORTED_FOR_EXACT_SELECTION")
            if set(p["optional"])-set(row["slots"]): raise ValueError("UNKNOWN_OPTIONAL_SLOT")
            for key,family in (("skinWeights","skins"),("irisWeights","iris")):
                options=row["palettes"][family]
                if set(p[key])-{o["id"] for o in options}: raise ValueError("UNKNOWN_PALETTE_WEIGHT")
                if options and not any(p[key].get(o["id"],1)>0 for o in options): raise ValueError("ZERO_TOTAL_WEIGHT")
            if seed is not None and (not isinstance(seed,str) or not 1<=len(seed)<=256): raise ValueError("INVALID_SEED")
            seed=seed if seed is not None else secrets.token_hex(16)
            rng=random.Random(seed)
            seen={morphology(c) for c in team if c["identity"]["speciesId"]==species and c["identity"]["gender"]==gender}
            def choose(options,weights=None):
                if not options: raise ValueError("EMPTY_REQUIRED_OPTIONS")
                if len({o["id"] for o in options})!=len(options): raise ValueError("MULTIPLE_ACTIVE_REVISIONS")
                return ref(rng.choices(options,weights=[weights.get(o["id"],1) for o in options],k=1)[0] if weights else rng.choice(options))
            last=None
            for attempt in range(1,p["maxRetries"]+2):
                if "compatibility" in row:
                    components,palettes,marks=config_parts(row,rng.choice(entries(row)))
                else:
                    components,palettes,marks={},{},{"scars":[],"tattoos":[]}
                    for key,slot in sorted(row["slots"].items()):
                        if key in ("scar","tattoo"):
                            if slot["options"] and rng.random()<p[key]:
                                marks["scars" if key=="scar" else "tattoos"]=[choose(slot["options"])]
                        else:
                            present=not slot["optional"] or rng.random()<p["optional"].get(key,p["defaultOptional"])
                            components[key]=choose(slot["options"]) if present else None
                    for role,family,slot,weights in (("skin","skins",None,p["skinWeights"]),("iris_color","iris","eyes",p["irisWeights"])):
                        if row["palettes"][family] and (slot is None or components.get(slot) is not None):
                            palettes[role]=choose(row["palettes"][family],weights)
                    hair_roles=[role for role,slot in (("hair_color","hair"),("brow_color","eyebrows"),("beard_color","facial-hair" if "facial-hair" in components else "pilosity")) if components.get(slot) is not None]
                    if hair_roles and row["palettes"]["hair"]:
                        colour=choose(row["palettes"]["hair"])
                        palettes.update({role:deepcopy(colour) for role in hair_roles})
                cfg={"schemaVersion":1,"identity":{"speciesId":species,"gender":gender,"appearanceRevision":1},
                     "template":deepcopy(row["template"]),"components":components,"palettes":palettes,"markings":marks,
                     "equipment":{"mode":"contextual"},"provenance":deepcopy(self.provenance),
                     "generation":{"mode":mode,"seed":seed,"algorithmVersion":(EVIDENCE_VERSION if "compatibility" in row else VERSION)+":"+digest(canonical(p))}}
                errors=validate_player({"race_id":species,"gender":gender,"portrait_config":cfg},permanent_paths=set())
                graphics,engine=self._prepared()
                errors+=graphics.validate(cfg,production=mode=="production",verify_resources=False)
                errors += [{"code":"ENGINE_REVISION_UNAVAILABLE","field":k}
                           for k,v in engine.items() if cfg["provenance"].get(k)!=v]
                if errors: continue
                duplicate=morphology(cfg) in seen
                last={"ok":True,"config":cfg,"diagnostics":[{"code":"DUPLICATE_ACCEPTED"}] if duplicate else [],
                      "attempts":attempt,"policy":deepcopy(p),"duplicate":duplicate}
                if not duplicate:return last
            return last or failure("NO_COMPATIBLE_CONFIGURATION")
        except (ValueError,TypeError,KeyError,AttributeError) as exc:
            return failure("INVALID_REQUEST",detail=str(exc))

    def batch(self,requests):
        results=[]
        for request in requests:
            try:results.append(self.generate(**request))
            except TypeError as exc:results.append(failure("INVALID_REQUEST",detail=str(exc)))
        return results

