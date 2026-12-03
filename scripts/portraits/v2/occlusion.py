"""Deterministic layer ordering and non-mutating protected-zone composition."""
from dataclasses import dataclass
import heapq
from PIL import Image, ImageChops

class OcclusionError(ValueError):
    pass

@dataclass(frozen=True)
class Layer:
    id: str
    category: str
    image: Image.Image
    support: Image.Image

def _check(image, mode):
    if image.mode != mode or image.size != (512, 512):
        raise OcclusionError("Invalid image mode or dimensions")

def _binary(mask):
    return mask.point(lambda n: 255 if n else 0)

def assemble(base, layers, edges, protected):
    """Edges are (behind, in_front). Protected pixels remain byte-identical."""
    _check(base, "RGBA")
    _check(protected, "L")
    layers = tuple(layers)
    nodes = {}
    alpha = {}
    for layer in layers:
        if not isinstance(layer.id, str) or not layer.id or layer.id in nodes:
            raise OcclusionError("Invalid or duplicate layer ID")
        _check(layer.image, "RGBA")
        _check(layer.support, "L")
        a = layer.image.getchannel("A")
        if ImageChops.multiply(a, ImageChops.invert(_binary(layer.support))).getbbox():
            raise OcclusionError("Layer outside declared support")
        alpha[layer.id] = ImageChops.multiply(a, ImageChops.invert(_binary(protected)))
        nodes[layer.id] = layer
    outgoing = {k:set() for k in nodes}
    for u,v in edges:
        if u not in nodes or v not in nodes or u == v:
            raise OcclusionError("Unknown or self-referencing dependency")
        outgoing[u].add(v)
    for u in nodes:
        for v in nodes:
            if nodes[u].category == "tattoo" and nodes[v].category == "scar":
                outgoing[u].add(v)
    indegree = {k:0 for k in nodes}
    for targets in outgoing.values():
        for v in targets:
            indegree[v] += 1
    ready = [k for k in nodes if indegree[k] == 0]
    heapq.heapify(ready)
    order = []
    while ready:
        u = heapq.heappop(ready)
        order.append(u)
        for v in sorted(outgoing[u]):
            indegree[v] -= 1
            if indegree[v] == 0:
                heapq.heappush(ready,v)
    if len(order) != len(nodes):
        raise OcclusionError("Cycle or contradictory ordering")
    reach = {}
    for u in reversed(order):
        reach[u] = set(outgoing[u])
        for v in outgoing[u]:
            reach[u].update(reach[v])
    for i,u in enumerate(order):
        for v in order[i+1:]:
            if v not in reach[u] and ImageChops.multiply(_binary(alpha[u]),_binary(alpha[v])).getbbox():
                raise OcclusionError("Ambiguous overlapping layers")
    result = base.copy()
    for u in order:
        layer = nodes[u].image.copy()
        layer.putalpha(alpha[u])
        result = Image.alpha_composite(result,layer)
    # Check every channel, including RGB under transparent pixels.
    for ch in ImageChops.difference(base,result).split():
        if ImageChops.multiply(ch,_binary(protected)).getbbox():
            raise OcclusionError("Protected pixels changed")
    return result, tuple(order)
