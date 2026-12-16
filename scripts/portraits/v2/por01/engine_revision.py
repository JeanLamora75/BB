"""Conservative source-build identity, independent of catalogue version.
Historical R2/R3 selection fixtures do not attest a runtime binary or environment.
"""
from .bundle import canonical, digest

ENGINE_VERSION = "bb-portrait-v2-source"

def engine_identity(manifest):
    sources = {p: h for p, h in manifest["resources"].items()
               if p.startswith("scripts/portraits/v2/") and p.endswith(".py")}
    if not sources:
        raise ValueError("ENGINE_SOURCE_UNAVAILABLE")
    return {"engineVersion": ENGINE_VERSION, "engineBuildId": digest(canonical(sources))}

def validate_engine(provenance, manifest):
    try:
        expected = engine_identity(manifest)
    except ValueError:
        return [{"code": "ENGINE_SOURCE_UNAVAILABLE"}]
    return [{"code": "ENGINE_REVISION_UNAVAILABLE", "field": key}
            for key, value in expected.items() if provenance.get(key) != value]
