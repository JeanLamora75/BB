import { getVisibleCandidates, projectCandidates, buildClusters } from '../../dist/world/density.js';
import { layoutLabels, territoryAnchor, markerText } from './labels.mjs';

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
  const labelLayer = svg('g', { 'data-label-layer': '', 'aria-hidden': 'true' }); geometry.append(labelLayer);
  function label(name, bounds) {
    const p = camera.worldToScreen({ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 });
    const t = svg('text', { x: p.x, y: p.y, 'text-anchor': 'middle' }); t.textContent = name; labelLayer.append(t);
  }
  if (view.kind === 'world') {
    for (const state of navigation.getRegions()) {
      const region = repository.getRegion(state.regionId);
      const g = svg('g', { class: `region region-${state.access === 'accessible' ? 'open' : 'locked'}`, 'data-region': region.regionId });
      for (const id of region.surfaceIds) appendSurface(g, repository.getSurface(id));
      layer.append(g); label(`${region.regionId} ${state.access === 'accessible' ? '✓' : '🔒'}`, region.geometryBounds);
    }
    return [];
  }
  const region = repository.getRegion(view.regionId);
  for (const id of region.surfaceIds) appendSurface(layer, repository.getSurface(id), 'territory');
  const values = regionCandidates(repository, navigation, region.regionId).filter(d => view.kind === 'region' || d.id === view.destinationId);
  const items = buildClusters(projectCandidates(getVisibleCandidates(values, region.regionId, camera), camera), previous);
  for (const item of items) {
    const interactive = view.kind === 'region';
    const button = document.createElement(interactive ? 'button' : 'span'); button.className = 'marker';
    if (interactive) { button.type = 'button'; button.dataset.item = item.id; }
    else { button.classList.add('marker-selected'); button.setAttribute('aria-hidden', 'true'); }
    button.dataset.access = item.access;
    button.style.left = `${item.anchor.x}px`; button.style.top = `${item.anchor.y}px`;
    const label = markerText(item, id => repository.getDestination(id).americanName);
    button.textContent = label.visible;
    if (interactive) { button.setAttribute('aria-label', label.accessible); button.title = label.accessible; } markers.append(button);
  }
  return items;
}

// Actual SVG text extents, with conservative padding for the outline.
export function renderRegionalLabels(geometry, repository, navigation, items, focused = null) {
  const { view, camera } = navigation.getState();
  if (view.kind === 'world') return;
  const layer = geometry.querySelector('[data-label-layer]');
  layer.replaceChildren();
  const region = repository.getRegion(view.regionId);
  const territories = region.territoryIds.flatMap(id => {
    const t = repository.getTerritory(id), p = territoryAnchor(t.surfaceIds.map(s => repository.getSurface(s)));
    return p ? [{ id, name: t.name ?? t.id, anchor: camera.worldToScreen(p) }] : [];
  });
  const measured = new Map(), padding = 3;
  function measure(text, kind) {
    const key = `${kind}:${text}`;
    if (!measured.has(key)) {
      const node = svg('text', { class: `label-${kind}`, visibility: 'hidden' }); node.textContent = text; layer.append(node);
      const b = node.getBBox(); node.remove();
      measured.set(key, { x: b.x, y: b.y, width: b.width + 2 * padding, height: b.height + 2 * padding });
    }
    return measured.get(key);
  }
  const selected = view.kind === 'region' ? null : view.destinationId;
  const labels = layoutLabels(items, territories, id => repository.getDestination(id).americanName, measure, camera.viewport, camera.zoom, selected, focused);
  for (const label of labels) {
    const b = measure(label.text, label.kind), r = label.rect;
    const node = svg('text', { class: `label-${label.kind}`, x: r.x + padding - b.x, y: r.y + padding - b.y });
    node.textContent = label.text; layer.append(node);
  }
}
