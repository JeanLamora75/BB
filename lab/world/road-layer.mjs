import { roadsR01 } from './assets/roads/R01.mjs';

const ns = 'http://www.w3.org/2000/svg';
const nodes = new Map(roadsR01.nodes.map(n => [n.id, n]));
const appearance = {
  RP: { color: '#674228', ratio: 1 },
  RS: { color: '#805937', ratio: 0.6 },
  CH: { color: '#88613e', ratio: 0.35, dash: '2 3' },
  'LM-M': { color: '#284e6a', ratio: 0.85, dash: '6 4' },
  'LM-L': { color: '#416e84', ratio: 0.6, dash: '3 3' }
};
const tiers = {
  world: new Set(['RP', 'LM-M']),
  region: new Set(['RP', 'RS', 'LM-M', 'LM-L']),
  local: new Set(Object.keys(appearance))
};
export function roadTier(view, zoom = 1, previousTier = null) {
  if (view.kind === 'world') return 'world';
  if (view.regionId !== roadsR01.regionId) return null;
  if (view.kind === 'region') return zoom >= 2.2 || (previousTier === 'local' && zoom >= 1.8) ? 'local' : 'region';
  if (view.kind === 'destination' || view.kind === 'challenge') return 'local';
  return null;
}
export function roadSegmentsForView(view, enabled = true, zoom = 1, previousTier = null) {
  const tier = roadTier(view, zoom, previousTier);
  return enabled && tier ? roadsR01.segments.filter(s => tiers[tier].has(s.category)) : [];
}
export function renderRoadLayer(group, view, matrix, enabled = true, zoom = 1) {
  group.setAttribute('transform', `matrix(${matrix.a} ${matrix.b} ${matrix.c} ${matrix.d} ${matrix.e} ${matrix.f})`);
  group.setAttribute('aria-hidden', 'true');
  group.setAttribute('pointer-events', 'none');
  group.style.pointerEvents = 'none';
  const previousTier = group.dataset.roadDetail;
  const tier = roadTier(view, zoom, previousTier);
  group.dataset.roadDetail = tier ?? '';
  const key = enabled && tier ? tier : 'hidden';
  if (group.dataset.roadTier === key) return;
  group.dataset.roadTier = key;
  const width = tier === 'world' ? 1.6 : tier === 'region' ? 2.8 : 3.2;
  const segments = roadSegmentsForView(view, enabled, zoom, previousTier).sort((a,b) => Number(!a.category.startsWith('LM-')) - Number(!b.category.startsWith('LM-')) || appearance[a.category].ratio - appearance[b.category].ratio);
  group.replaceChildren(...segments.map(segment => {
    const a = nodes.get(segment.from), b = nodes.get(segment.to);
    const style = appearance[segment.category];
    const line = document.createElementNS(ns, 'line');
    const attrs = { x1:a.x, y1:a.y, x2:b.x, y2:b.y,
      stroke:style.color, 'stroke-width':width * style.ratio,
      'stroke-linecap':'round', 'vector-effect':'non-scaling-stroke',
      'pointer-events':'none', 'data-road-category':segment.category,
      'data-road-id':segment.id };
    if (style.dash) attrs['stroke-dasharray'] = style.dash;
    for (const [k,v] of Object.entries(attrs)) line.setAttribute(k, String(v));
    line.style.pointerEvents = 'none';
    return line;
  }));
}
