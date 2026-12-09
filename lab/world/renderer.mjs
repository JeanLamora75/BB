import { getVisibleCandidates, projectCandidates, buildClusters } from '../../dist/world/density.js';

const ns = 'http://www.w3.org/2000/svg';
export function surfacePath(surface) {
  return surface.rings.map(r => r.map((p, i) => `${i ? 'L' : 'M'} ${p.x},${p.y}`).join(' ') + ' Z').join(' ');
}
function svg(name, attributes = {}) {
  const node = document.createElementNS(ns, name);
  for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, String(v));
  return node;
}
function appendSurface(parent, surface, className = '') {
  parent.append(svg('path', { d: surfacePath(surface), 'fill-rule': 'evenodd', class: className }));
}
export function regionCandidates(repository, navigation, regionId) {
  const access = new Map(navigation.getDestinationsForRegion().map(d => [d.destinationId, d.access]));
  return repository.getDestinationsForRegion(regionId).map(d => ({ id: d.id, regionId, x: d.x, y: d.y, category: d.category, access: access.get(d.id), radius: 22 }));
}
export function renderMap(geometry, markers, repository, navigation, previous = []) {
  const { camera, view } = navigation.getState();
  const { width, height } = camera.viewport;
  geometry.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const m = camera.getMatrix(), layer = svg('g', { transform: `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})` });
  geometry.replaceChildren(layer); markers.replaceChildren();
  const labelLayer = svg('g'); geometry.append(labelLayer);
  function label(name, bounds) {
    const p = camera.worldToScreen({ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 });
    const t = svg('text', { x: p.x, y: p.y, 'text-anchor': 'middle' }); t.textContent = name; labelLayer.append(t);
  }
  if (view.kind === 'world') {
    for (const state of navigation.getRegions()) {
      const region = repository.getRegion(state.regionId);
      const g = svg('g', { class: `region region-${state.access === 'accessible' ? 'open' : 'locked'}`, 'data-region': region.regionId });
      for (const id of region.surfaceIds) appendSurface(g, repository.getSurface(id));
      layer.append(g); label(region.regionId, region.geometryBounds);
    }
    return [];
  }
  const region = repository.getRegion(view.regionId);
  for (const id of region.surfaceIds) appendSurface(layer, repository.getSurface(id), 'territory');
  if (view.kind !== 'region') return [];
  const values = regionCandidates(repository, navigation, region.regionId);
  const items = buildClusters(projectCandidates(getVisibleCandidates(values, region.regionId, camera), camera), previous);
  for (const item of items) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'marker';
    button.dataset.item = item.id; button.dataset.access = item.access;
    button.style.left = `${item.anchor.x}px`; button.style.top = `${item.anchor.y}px`;
    const name = item.count === 1 ? repository.getDestination(item.memberIds[0]).americanName : `${item.count} destinations, ${item.accessibleCount} accessibles`;
    button.textContent = item.count === 1 ? (item.access === 'locked' ? '🔒' : item.members[0].category) : String(item.count);
    button.setAttribute('aria-label', `${name} — ${item.access === 'locked' ? 'verrouillé' : item.access === 'mixed' ? 'mixte' : 'accessible'}`);
    button.title = button.getAttribute('aria-label'); markers.append(button);
  }
  return items;
}
