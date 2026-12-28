import { getVisibleCandidates, projectCandidates, buildClusters } from '../density.js';
import { layoutLabels, territoryAnchor, markerText } from './labels.mjs';
import { ornamentUrl, worldLabel } from './wm-da05-assets.mjs';
import { renderRoadLayer } from './road-layer.mjs';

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
const scenes = new WeakMap();
function sceneFor(geometry, markers, repository, view) {
  const mapId = view.kind === 'world' ? 'R00' : view.regionId;
  let scene = scenes.get(geometry);
  if (!scene || scene.repository !== repository || scene.mapId !== mapId || scene.markers !== markers) {
    const layer = svg('g'), roads = svg('g', { 'data-road-layer': '', 'aria-hidden': 'true', 'pointer-events': 'none' }), labels = svg('g', { 'data-label-layer': '', 'aria-hidden': 'true' });
    const regions = new Map();
    if (mapId === 'R00') {
      for (const region of repository.getRegions()) {
        const g = svg('g', { 'data-region': region.regionId });
        for (const id of region.surfaceIds) appendSurface(g, repository.getSurface(id));
        layer.append(g); regions.set(region.regionId, g);
      }
    } else {
      for (const id of repository.getRegion(mapId).surfaceIds) appendSurface(layer, repository.getSurface(id), 'territory');
    }
    geometry.replaceChildren(layer, roads, labels); markers.replaceChildren();
    scene = { mapId, repository, markers, layer, roads, labels, regions, nodes: new Map() };
    scenes.set(geometry, scene);
  }
  return scene;
}
export function fullTarget(item, viewport) {
  const { x, y } = item.anchor, r = item.radius;
  return x-r >= 0 && y-r >= 0 && x+r <= viewport.width && y+r <= viewport.height;
}
function updateMarkers(scene, items, interactive, repository, viewport, art) {
  const desired = new Set(items.map(item => (interactive ? 'button:' : 'selected:') + item.id));
  for (const [key, node] of scene.nodes) if (!desired.has(key)) { node.remove(); scene.nodes.delete(key); }
  items.forEach((item, index) => {
    const key = (interactive ? 'button:' : 'selected:') + item.id;
    let button = scene.nodes.get(key);
    if (!button) {
      button = document.createElement(interactive ? 'button' : 'span'); button.className = 'marker';
      if (interactive) { button.type = 'button'; button.dataset.item = item.id; }
      else { button.classList.add('marker-selected'); button.setAttribute('aria-hidden', 'true'); }
      scene.nodes.set(key, button);
    }
    button.dataset.access = item.access;
    button.style.left = `${item.anchor.x}px`; button.style.top = `${item.anchor.y}px`;
    const label = markerText(item, id => repository.getDestination(id).americanName);
    if (button.textContent !== label.visible) button.textContent = label.visible;
    const symbol=item.count===1?art?.[item.members[0].category]:null;
    if(symbol){button.dataset.art='true';button.dataset.artCategory=item.members[0].category;button.style.setProperty('--symbol-opacity',String(symbol.opacity??1));button.style.setProperty('--symbol-url','url("'+symbol.url+'")');button.style.setProperty('--symbol-width',symbol.asset.cssWidth+'px');button.style.setProperty('--symbol-height',(symbol.asset.height*symbol.asset.cssWidth/symbol.asset.width)+'px')}
    else if(button.dataset.art){delete button.dataset.art;delete button.dataset.artCategory;button.style.removeProperty('--symbol-opacity');button.style.removeProperty('--symbol-url');button.style.removeProperty('--symbol-width');button.style.removeProperty('--symbol-height')}
    if (interactive) {
      button.setAttribute('aria-label', label.accessible); button.title = label.accessible;
      // A clipped circle is not a full-size target; its members remain in the panel list.
      button.hidden = !fullTarget(item, viewport);
    }
    const at = scene.markers.children[index];
    if (at !== button) scene.markers.insertBefore(button, at ?? null);
  });
}
export function renderMap(geometry, markers, repository, navigation, previous = [], art = null, roadsEnabled = true, preserveLocalities = false, priorityIds = []) {
  const { camera, view } = navigation.getState();
  const { width, height } = camera.viewport;
  geometry.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const scene = sceneFor(geometry, markers, repository, view), m = camera.getMatrix();
  scene.layer.setAttribute('transform', `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
  renderRoadLayer(scene.roads, view, m, roadsEnabled, camera.zoom);
  if (view.kind === 'world') {
    scene.labels.replaceChildren();
    const occupied = [];
    for (const state of navigation.getRegions()) {
      const region = repository.getRegion(state.regionId), g = scene.regions.get(region.regionId);
      g.setAttribute('class', `region region-${state.access === 'accessible' ? 'open' : 'locked'}`);
      const b = region.geometryBounds, p = camera.worldToScreen({ x: b.x + b.width / 2, y: b.y + b.height / 2 });
      const t = svg('text', { x: p.x, y: p.y, 'text-anchor': 'middle' });
      t.textContent = `${region.regionId} ${state.access === 'accessible' ? '✓' : '🔒'}`;
      t.setAttribute('class', 'wm-world-label-fallback');
      scene.labels.append(t);
      const entry = worldLabel(region, p, camera.viewport, occupied);
      const badge = svg('g', { class: 'wm-world-label-art', 'pointer-events': 'none' });
      const open = state.access === 'accessible';
      const image = svg('image', { x:p.x-12, y:p.y-20, width:24, height:24,
        href:ornamentUrl(open ? 'ICO02-accessible.png' : 'ICO02-verrouille.png'), 'pointer-events':'none' });
      badge.append(image);
      if (entry) {
        const name = svg('text', { x:p.x, y:p.y+15, 'text-anchor':'middle', class:'wm-world-region-name' });
        name.textContent = entry.text; badge.append(name);
      }
      scene.labels.append(badge);
    }
    return [];
  }
  const region = repository.getRegion(view.regionId);
  const values = regionCandidates(repository, navigation, region.regionId).filter(d => preserveLocalities || view.kind === 'region' || d.id === view.destinationId);
  let items;
  if (preserveLocalities && priorityIds.length) {
    const priority = new Set(priorityIds);
    const forced = priorityIds.map(id => repository.getDestination(id)).filter(Boolean).map(d => ({
      id:d.id,regionId:d.regionId,x:d.x,y:d.y,category:d.category,access:'accessible',radius:22
    }));
    const singles = forced.flatMap(d => buildClusters(projectCandidates(getVisibleCandidates([d],d.regionId,camera),camera)));
    // The player atlas is continuous: regionId here is only a density grouping key.
    const allVisible = repository.getDestinations().filter(d=>!priority.has(d.id)).map(d=>({
      id:d.id,regionId:region.regionId,x:d.x,y:d.y,category:d.category,access:'accessible',radius:22
    }));
    const remaining = projectCandidates(getVisibleCandidates(allVisible,region.regionId,camera),camera);
    items = [...buildClusters(remaining,previous.map(g=>g.filter(id=>!priority.has(id))).filter(g=>g.length)),...singles];
  } else items = buildClusters(projectCandidates(getVisibleCandidates(values, region.regionId, camera), camera), previous);
  updateMarkers(scene, items, preserveLocalities || view.kind === 'region', repository, camera.viewport, art);
  return items;
}

// Actual SVG text extents, with conservative padding for the outline.
export function renderRegionalLabels(geometry, repository, navigation, items, focused = null, preserveLocalities = false) {
  const { view, camera } = navigation.getState();
  if (view.kind === 'world') return;
  const layer = geometry.querySelector('[data-label-layer]');
  layer.replaceChildren();
  const region = repository.getRegion(view.regionId);
  const territories = region.territoryIds.flatMap(id => {
    const t = repository.getTerritory(id), p = territoryAnchor(t.surfaceIds.map(s => repository.getSurface(s)));
    return p ? [{ id, name: t.name ?? t.id, anchor: camera.worldToScreen(p) }] : [];
  });
  const parchment = true;
  const scene = scenes.get(geometry);
  const labelItems = items.map(item => {
    const node = scene?.nodes.get((preserveLocalities || view.kind === 'region' ? 'button:' : 'selected:') + item.id);
    if (!node?.dataset.art) return item;
    const w = parseFloat(node.style.getPropertyValue('--symbol-width')), h = parseFloat(node.style.getPropertyValue('--symbol-height'));
    if (!(w > 0 && h > 0)) return item;
    return { ...item, visualBounds: { x: item.anchor.x - w / 2, y: item.anchor.y - h, width: w, height: h } };
  });
  const measured = new Map();
  function styleLabel(node, kind, category) {
    if (parchment && kind === 'destination') {
      node.style.cssText = 'font-family:Georgia,serif;font-size:' + (category === 'M' ? 15 : category === 'V' ? 13 : 11) + 'px;font-weight:700;fill:#352313;stroke:none;paint-order:normal';
    }
  }
  function measure(text, kind, category) {
    const key = `${kind}:${category ?? ''}:${text}`;
    if (!measured.has(key)) {
      const node = svg('text', { class: `label-${kind}`, visibility: 'hidden' }); styleLabel(node, kind, category); node.textContent = text; layer.append(node);
      const b = node.getBBox(); node.remove();
      const px = parchment && kind === 'destination' ? (category === 'M' ? 12 : category === 'V' ? 9 : 7) : 3, py = parchment && kind === 'destination' ? (category === 'M' ? 5 : 4) : 3;
      measured.set(key, { x: b.x, y: b.y, width: b.width + 2 * px, height: b.height + 2 * py, px, py });
    }
    return measured.get(key);
  }
  const selected = view.kind === 'region' ? null : view.destinationId;
  const labels = layoutLabels(labelItems.filter(item => fullTarget(item, camera.viewport)), territories, id => repository.getDestination(id).americanName, measure, camera.viewport, camera.zoom, selected, focused);
  if(preserveLocalities){
    const named=new Set(labels.filter(l=>l.kind==='destination').map(l=>l.id));
    const overlap=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
    for(const item of labelItems.filter(i=>i.count===1&&fullTarget(i,camera.viewport))){
      const id=item.memberIds[0];if(named.has(id))continue;
      const text=repository.getDestination(id).americanName,category=item.members[0].category;
      const {width,height}=measure(text,'destination',category);
      const x=Math.max(0,Math.min(camera.viewport.width-width,item.anchor.x-width/2));
      const bottom=item.visualBounds?item.visualBounds.y+item.visualBounds.height:item.anchor.y+item.radius;
      const top=item.visualBounds?.y??item.anchor.y-item.radius;
      const candidates=[bottom+3,top-height-3,bottom+height+6,top-2*height-6].map(y=>({x,y,width,height})).filter(r=>r.y>=0&&r.y+r.height<=camera.viewport.height);
      const rect=candidates.find(r=>!labels.some(l=>overlap(r,l.rect))&&!labelItems.some(i=>i.visualBounds&&overlap(r,i.visualBounds)))??candidates.find(r=>!labels.some(l=>overlap(r,l.rect)))??candidates[0];
      if(rect)labels.push({id,text,kind:'destination',category,rect,leader:item.anchor});
    }
  }
  if (parchment) {
    const defs = svg('defs'), gradient = svg('linearGradient', { id: 'wm-v3-label-parchment', x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
    for (const [offset, color] of [['0%','#c99a59'],['25%','#f4dfae'],['72%','#ecd19b'],['100%','#bd8a4c']]) gradient.append(svg('stop', { offset, 'stop-color': color }));
    defs.append(gradient); layer.append(defs);
  }
  for (const label of labels) {
    const b = measure(label.text, label.kind, label.category), r = label.rect;
    if(label.leader)layer.append(svg('line',{x1:label.leader.x,y1:label.leader.y,x2:r.x+r.width/2,y2:r.y+r.height/2,stroke:'#e9d4a7','stroke-width':'1.5','pointer-events':'none'}));
    if (parchment && label.kind === 'destination') {
      const x = r.x + 2, y = r.y + 2, w = r.width - 4, h = r.height - 4, active = label.id === selected || label.id === focused;
      const d = `M${x} ${y} Q${x+w/2} ${y+2} ${x+w} ${y} L${x+w-4} ${y+h/2} L${x+w} ${y+h} Q${x+w/2} ${y+h-2} ${x} ${y+h} L${x+4} ${y+h/2} Z`;
      layer.append(svg('path', { d, style: 'fill:#302218;stroke:none;pointer-events:none', opacity: '.45', transform: 'translate(0 1)' }));
      layer.append(svg('path', { d, style: 'fill:url(#wm-v3-label-parchment);stroke:' + (active ? '#e5ad35' : '#91602f') + ';stroke-width:' + (active ? '2' : '1') + ';pointer-events:none' }));
    }
    const node = svg('text', { class: `label-${label.kind}`, x: r.x + b.px - b.x, y: r.y + b.py - b.y });
    styleLabel(node, label.kind, label.category); node.textContent = label.text; layer.append(node);
  }
}
