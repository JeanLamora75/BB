"""PERF-01: bounded, session-local caches; H04 pixel operations unchanged."""
from functools import lru_cache
import re
import numpy as np
from PIL import Image
from . import motifs
from .catalogue import drawings, lookup
from .placement_h03 import frame, placement
from .recolor_emblems_r03 import colorize, apply_painted
from .renderer import BannerRenderer


class CachedBannerRenderer(BannerRenderer):
    def __init__(self, root):
        super().__init__(root)
        self._shape = lru_cache(maxsize=2)(self._load_shape)
        self._motif = lru_cache(maxsize=10)(self._load_motif)
        self._fraction = lru_cache(maxsize=6)(self._load_fraction)
        self._emblem = lru_cache(maxsize=16)(self._load_emblem)
        self._base = lru_cache(maxsize=4)(self._render_base)
        self._result = lru_cache(maxsize=6)(self._render)

    def _load_shape(self, sid):
        b = lookup(self.catalogue['shapes'], sid)
        folder = (self.root / b['assets']['base']).parent
        sh = motifs.load_shape(folder)
        with Image.open(folder / 'wear-mask.png') as im:
            wear = np.array(im.convert('L'))
        return sh, wear, motifs.geometry(sh[0], sh[3], sh[2], b['id']), frame(sh[0])

    def _load_motif(self, mid):
        return motifs.load_motif(self.root / lookup(self.catalogue['motifs'], mid)['path'])

    def _load_fraction(self, sid, mid):
        sh, _, geo, _ = self._shape(sid)
        return motifs.secondary_mask(sh[0], sh[3], self._motif(mid), geo)

    def _load_emblem(self, eid):
        e = lookup(drawings(self.catalogue), eid)
        a = e['assets']
        with Image.open(self.root / a['neutral']) as im:
            n = np.array(im.convert('RGBA'))
        masks = []
        for k in ('maskPrimary', 'maskSecondary', 'maskProtected'):
            with Image.open(self.root / a[k]) as im:
                masks.append(np.array(im.convert('L')))
        return n, masks

    def _render_base(self, sid, mid, primary, secondary):
        sh, wear, geo, _ = self._shape(sid)
        return motifs.render(sh, self._motif(mid), primary, secondary, geo=geo,
                             secondary_fraction=self._fraction(sid, mid), wear=wear, shape_id=sid)

    def _render(self, sid, mid, primary, secondary, eid, diagnostics=None):
        banner = self._base(sid, mid, primary, secondary)
        if eid is None:
            return banner
        sh, wear, geo, fr = self._shape(sid)
        n, masks = self._emblem(eid)
        paint = colorize(n, masks, secondary, primary)
        rect = placement(self.profiles[eid], fr)
        result, changed = apply_painted(banner, sh, wear, paint, geo, (primary, secondary),
                                        placement=rect, diagnostics=diagnostics)
        if diagnostics is not None:
            diagnostics['changed_pixels'] = changed
        return result

    def render(self, shape_id, motif_id, primary, secondary, emblem_id=None, *, diagnostics=None):
        if not all(re.fullmatch(r'#[0-9a-fA-F]{6}', c) for c in (primary, secondary)):
            raise ValueError('Couleurs attendues : #RRGGBB')
        key = (shape_id.lower(), motif_id.lower(), primary.lower(), secondary.lower(),
               emblem_id.lower() if emblem_id is not None else None)
        image = self._result(*key) if diagnostics is None else self._render(*key, diagnostics=diagnostics)
        return image.copy()

    def clear(self):
        for cache in (self._result, self._base, self._fraction, self._motif, self._shape, self._emblem):
            cache.cache_clear()
