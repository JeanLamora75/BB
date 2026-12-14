"""Canonical hash primitives for already validated visual projections."""
import hashlib
import json

MAX_SAFE = 9007199254740991

def canonical(value):
    if value is None or type(value) is bool:
        return json.dumps(value)
    if type(value) is int:
        if abs(value) > MAX_SAFE:
            raise ValueError("unsafe integer")
        return str(value)
    if type(value) is str:
        value.encode("utf-8", errors="strict")
        return json.dumps(value, ensure_ascii=False)
    if type(value) is list:
        return "[" + ",".join(map(canonical, value)) + "]"
    if type(value) is dict:
        if any(type(k) is not str for k in value):
            raise ValueError("non-string key")
        return "{" + ",".join(canonical(k) + ":" + canonical(value[k])
                              for k in sorted(value)) + "}"
    raise ValueError("unsupported canonical type")

def digest(domain, payload):
    return hashlib.sha256(canonical(["bb-portrait-v1", domain, payload]).encode("utf-8")).hexdigest()

def identity_hash(visual_identity):
    return digest("identity", visual_identity)

def composition_hash(identity, effective_context, effective_resources):
    return digest("composition", [checked_hash(identity), effective_context, effective_resources])

def checked_hash(value):
    if not isinstance(value, str) or len(value) != 64 or any(c not in "0123456789abcdef" for c in value):
        raise ValueError("invalid SHA-256")
    return value

def render_hash(composition, size, fmt, encoder):
    if type(size) is not int or size not in (64, 128, 256, 512) or fmt not in ("png", "webp"):
        raise ValueError("unsupported variant")
    return digest("render", [checked_hash(composition), size, fmt, encoder])
