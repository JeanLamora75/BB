import { resolveLabels } from '../density.js';
import { containsPoint } from '../repository.js';

// Diagnostic thresholds; no change to destination positions or access.
export function labelEligible(category, zoom, priority = false) {
  return priority || zoom >= (category === 'M' ? 1 : category === 'V' ? 1.5 : 2.5);
}
const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const inside = (r, v) => r.x >= 0 && r.y >= 0 && r.x + r.width <= v.width && r.y + r.height <= v.height;
function touches(r, item) {
  if (item.visualBounds && overlaps(r, item.visualBounds)) return true;
  const { x, y } = item.anchor;
  return Math.hypot(x - Math.max(r.x, Math.min(x, r.x + r.width)), y - Math.max(r.y, Math.min(y, r.y + r.height))) < item.radius;
}
export function layoutLabels(items, territories, name, measure, viewport, zoom, selected = null, focused = null) {
  const candidates = [];
  for (const item of items) {
    if (item.count !== 1) continue;
    const id = item.memberIds[0], category = item.members[0].category;
    if (!labelEligible(category, zoom, id === selected || id === focused)) continue;
    const text = name(id), { width, height } = measure(text, 'destination', category);
    const above = { x: item.anchor.x - width / 2, y: Math.min(item.anchor.y - item.radius, item.visualBounds?.y ?? Infinity) - 3 - height, width, height };
    const below = { ...above, y: item.visualBounds ? item.visualBounds.y + item.visualBounds.height : item.anchor.y + item.radius + 3 };
    const right = { ...above, x: Math.max(item.anchor.x + item.radius, item.visualBounds ? item.visualBounds.x + item.visualBounds.width : -Infinity) + 3, y: item.anchor.y - height / 2 };
    const left = { ...right, x: Math.min(item.anchor.x - item.radius, item.visualBounds?.x ?? Infinity) - width - 3 };
    const rect = (item.visualBounds ? [below, above, right, left] : [above, below]).find(r => inside(r, viewport) && !items.some(i => i === item && item.visualBounds ? overlaps(r, item.visualBounds) : touches(r, i)));
    if (rect) candidates.push({ id, text, kind: 'destination', category, rect });
  }
  const byId = new Map(candidates.map(l => [l.id, l]));
  const accepted = resolveLabels(items, candidates, selected, focused, viewport).map(id => byId.get(id));
  for (const t of territories) {
    const { width, height } = measure(t.name, 'territory');
    const rect = { x: t.anchor.x - width / 2, y: t.anchor.y - height / 2, width, height };
    if (inside(rect, viewport) && !accepted.some(l => overlaps(l.rect, rect)) && !items.some(i => touches(rect, i))) accepted.push({ id: t.id, text: t.name, kind: 'territory', rect });
  }
  return accepted;
}
function area(ring) {
  return Math.abs(ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p.x * q.y - q.x * p.y; }, 0)) / 2;
}
function surfaceArea(s) { return area(s.rings[0]) - s.rings.slice(1).reduce((sum, r) => sum + area(r), 0); }
const anchors = new WeakMap();
function surfaceAnchor(surface) {
  if (anchors.has(surface)) return anchors.get(surface);
  const points = surface.rings.flat(), low = Math.min(...points.map(p => p.y)), high = Math.max(...points.map(p => p.y));
  let best = null, widest = 0;
  for (let i = 0; i < 24; i++) {
    const y = low + (high - low) * (i + 0.5) / 24, xs = [];
    for (const ring of surface.rings) for (let j = 0; j < ring.length; j++) {
      const a = ring[j], b = ring[(j + 1) % ring.length];
      if ((a.y > y) !== (b.y > y)) xs.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
    }
    xs.sort((a, b) => a - b);
    for (let j = 0; j + 1 < xs.length; j += 2) {
      const width = xs[j + 1] - xs[j], p = { x: (xs[j] + xs[j + 1]) / 2, y };
      if (width > widest && containsPoint(surface, p)) { best = Object.freeze(p); widest = width; }
    }
  }
  anchors.set(surface, best); return best;
}
export function territoryAnchor(surfaces) {
  for (const s of [...surfaces].sort((a, b) => surfaceArea(b) - surfaceArea(a) || order(a.id, b.id))) {
    const anchor = surfaceAnchor(s); if (anchor) return anchor;
  }
  return null;
}
export function markerFocusKey(oldItem, items) {
  if (!oldItem) return null;
  const exact = items.find(i => i.id === oldItem.id);
  if (exact) return `item:${exact.id}`;
  const related = items.find(i => i.memberIds.includes(oldItem.memberIds[0])) ?? items.find(i => i.memberIds.some(id => oldItem.memberIds.includes(id)));
  return related ? `item:${related.id}` : `destination:${oldItem.memberIds[0]}`;
}
export function backFocusKey(view) {
  if (view.kind === 'region') return `region:${view.regionId}`;
  if (view.kind === 'destination') return `destination:${view.destinationId}`;
  if (view.kind === 'challenge') return `team:${view.challenge.opponentId}`;
  return null;
}
export function markerText(item, name) {
  if (item.count === 1) return { visible: item.access === 'locked' ? '🔒' : item.members[0].category, accessible: `${name(item.memberIds[0])} — ${item.access === 'locked' ? 'verrouillée' : 'accessible'}` };
  return { visible: item.access === 'mixed' ? `${item.accessibleCount}/${item.count}` : item.access === 'locked' ? `${item.count}🔒` : String(item.count), accessible: `${item.count} destinations — ${item.accessibleCount} accessible(s), ${item.count - item.accessibleCount} verrouillée(s)` };
}
