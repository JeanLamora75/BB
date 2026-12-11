import { WorldRepository } from '../../dist/world/repository.js';
import { Navigation } from '../../dist/world/navigation.js';
import { createPilotScenario } from '../../dist/world/simulation.js';
import { resolveCluster } from '../../dist/world/density.js';
import { renderMap, regionCandidates, renderRegionalLabels } from './renderer.mjs';
import { bindMapInteraction } from './interaction.mjs';
import { markerFocusKey, backFocusKey } from './labels.mjs';
import { Artwork, validateBootstrap, presentationBounds } from './asset-loader.mjs';

const $ = id => document.getElementById(id);
const map = $('map'), geometry = $('geometry'), markers = $('markers'), panel = $('panel-body'), title = $('panel-title');
const status = message => {
  $('status').textContent = message;
  // Only successful unqualified RUN notices can disappear visually in player World.
  const routine = /^RUN R00 — (?:eco|standard|hd)(?: avec cadre)? · défi simulé$/.test(message);
  $('status').dataset.routine = String(routine);
  // Navigation messages must not hide a recovery control after an artwork failure.
  if (message.startsWith('Fond RUN indisponible')) document.body.dataset.artRecovery = 'true';
  else if (message.startsWith('RUN ')) document.body.dataset.artRecovery = 'false';
};
const reasons = { 'region-locked': 'Région verrouillée dans ce scénario.', 'destination-locked': 'Destination verrouillée dans ce scénario.', 'no-teams': 'Aucune équipe disponible.', 'invalid-opponent': 'Adversaire non disponible.' };
function context(label, messages) {
  const box = document.createElement('section');
  box.className = 'wm-context';
  const heading = document.createElement('h3');
  heading.textContent = label;
  box.append(heading);
  for (const message of messages) {
    const p = document.createElement('p');
    p.textContent = message;
    box.append(p);
  }
  panel.append(box);
}
function button(label, key, primary = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.dataset.focusKey = key;
  b.className = 'wm-action ' + (primary ? 'wm-action-primary' : 'wm-action-secondary');
  panel.append(b);
}
function worldRegionRow(name, id, accessible) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'wm-region-row';
  b.dataset.focusKey = 'region:' + id;
  b.dataset.access = accessible ? 'open' : 'locked';
  const icon = document.createElement('span');
  icon.className = 'wm-region-icon';
  icon.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'wm-region-name';
  label.textContent = name;
  const state = document.createElement('span');
  state.className = 'wm-region-state';
  state.textContent = accessible ? 'Accessible' : 'Verrouillée';
  b.append(icon, label, state);
  panel.append(b);
}
function viewport() { return { width: Math.max(1, map.clientWidth), height: Math.max(1, map.clientHeight) }; }
async function start() {
  // Generated from the pinned sources; missing or incompatible input must fail visibly.
  const { pilotSchema, pilot } = await import('./assets/geometry/pilot.mjs');
  if (pilotSchema !== 1) throw new Error('Version du corpus de diagnostic incompatible.');
  // Explicit diagnostic fixture only; a normal startup requires the approved RUN.
  const diagnostic=document.documentElement.dataset.diagnostic==='true';
  const base=diagnostic?null:new URL('./assets/',import.meta.url);
  const boot=diagnostic?null:validateBootstrap(await (async()=>{const r=await fetch(new URL('manifest.json',base),{cache:'no-store'});if(!r.ok)throw Error('manifeste RUN absent');return r.json()})());
  const framed=boot?{...pilot,regions:pilot.regions.map(r=>{const a=boot.assets[boot.profiles.standard.maps[r.regionId].fund], [x,y,width,height]=a.viewBounds;return {...r,viewBounds:{x,y,width,height},assetIds:Object.values(boot.profiles).map(p=>p.maps[r.regionId].fund)}})}:pilot;
  const repository = new WorldRepository(framed);
  const navigation = new Navigation(repository, createPilotScenario(repository, 'S01'), viewport());
  let items = [], previousRegion = null, groupMembers = null, groupKey = null, hovered = null, drawing = false;
  function focusKey(key) {
    if (!key) return false;
    const nodes = key.startsWith('item:') ? markers.querySelectorAll('[data-item]') : panel.querySelectorAll('[data-focus-key]');
    const node = [...nodes].find(n => key.startsWith('item:') ? `item:${n.dataset.item}` === key : n.dataset.focusKey === key);
    if (!node) return false;
    if (key.startsWith('item:')) {
      const a = node.getBoundingClientRect(), b = map.getBoundingClientRect();
      if (a.left < b.left || a.top < b.top || a.right > b.right || a.bottom > b.bottom) return false;
    }
    node.focus({ preventScroll: true });
    if (!key.startsWith('item:')) node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return true;
  }
  function priorityId() {
    const active = document.activeElement, key = active?.dataset.focusKey;
    if (key?.startsWith('destination:') && panel.contains(active)) return key.slice(12);
    const item = items.find(i => i.id === active?.dataset.item && markers.contains(active));
    return item?.count === 1 ? item.memberIds[0] : hovered;
  }
  function drawLabels() { if (!drawing) renderRegionalLabels(geometry, repository, navigation, items, priorityId()); }
  const artwork=boot?new Artwork(boot,base,$('artwork'),status,()=>{if(!drawing)drawMap(false)}):null;
  if(artwork)window.bbWorldDiagnostics=()=>artwork.getDiagnostics();
  function drawMap(load=true) {
    drawing = true;
    const active = document.activeElement, oldItem = markers.contains(active) ? items.find(i => i.id === active.dataset.item) : null;
    const { view } = navigation.getState();
    let { camera } = navigation.getState();
    const regionId = view.kind === 'region' ? view.regionId : null;
    const mapId = view.kind === 'world' ? 'R00' : view.regionId;
    const history = regionId && regionId === previousRegion ? items.map(i => i.memberIds) : [];
    if(artwork){
      if(load)void artwork.show(mapId,$('profile').value,$('frame').checked,camera,window.devicePixelRatio,navigator.connection);
      const frame=artwork.presentationFrame;
      const bounds=frame?.mapId===mapId?presentationBounds(frame):null;
      const result=navigation.setPresentationBounds(bounds);
      if(!result.ok)throw Error('Cadrage décoratif incompatible');
      camera=result.state.camera;
      artwork.paint(camera);
    }
    items = renderMap(geometry, markers, repository, navigation, history, artwork?.markerArt, $('show-roads').checked);
    previousRegion = regionId; hovered = null;
    if (oldItem && regionId && !focusKey(markerFocusKey(oldItem, items)) && !focusKey(`destination:${oldItem.memberIds[0]}`)) title.focus({ preventScroll: true });
    drawing = false; drawLabels();
    $('zoom').textContent = `×${camera.zoom.toFixed(2)}`;
  }
  function clearGroup() { groupMembers = null; groupKey = null; }
  function transition(result, restore = null, preserveGroup = false) {
    interaction.cancel();
    if (!result.ok) { status(reasons[result.reason] ?? `Action indisponible : ${result.reason}`); return; }
    if (!preserveGroup) clearGroup(); if(!artwork)status('Rendu géographique provisoire — équipes et défi simulés.'); draw(); if (!focusKey(restore)) title.focus();
  }
  function draw() {
    const { view, mode } = navigation.getState();
    $('back').disabled = view.kind === 'world'; $('lab-controls').hidden = mode !== 'lab';
    $('panel').dataset.view = view.kind;
    document.body.dataset.view = view.kind;
    document.body.dataset.mode = mode;
    $('world-progress').hidden = view.kind !== 'world';
    $('world-segments').hidden = view.kind !== 'world';
    $('panel-kind').textContent = { world: 'Carte du monde', region: 'Région', destination: 'Destination', challenge: 'Défi simulé' }[view.kind];
    panel.replaceChildren(); drawMap();
    if (view.kind === 'world') {
      title.textContent = 'Les régions';
      const regions = navigation.getRegions();
      const accessible = regions.filter(r => r.access === 'accessible').length;
      $('world-progress').textContent = `${accessible} / ${regions.length} régions accessibles`;
      $('world-segments').replaceChildren(...regions.map(r => {
        const segment = document.createElement('span');
        segment.dataset.access = r.access === 'accessible' ? 'open' : 'locked';
        return segment;
      }));
      for (const r of regions) {
        const region = repository.getRegion(r.regionId);
        worldRegionRow(region.name, r.regionId, r.access === 'accessible');
      }
    } else if (view.kind === 'region') {
      title.textContent = repository.getRegion(view.regionId).name;
      const list = navigation.getDestinationsForRegion();
      if (groupMembers) button('Toutes les destinations', 'group:all');
      if (!list.length) context('Destinations', ['Aucune destination pilote dans cette région.']);
      for (const d of list) {
        if (groupMembers && !groupMembers.includes(d.destinationId)) continue;
        const destination = repository.getDestination(d.destinationId);
        button(`${destination.americanName} — ${d.access === 'locked' ? 'verrouillée' : 'accessible'}`, `destination:${d.destinationId}`, d.access !== 'locked');
      }
    } else {
      const destination = repository.getDestination(view.destinationId), d = navigation.getDestination();
      title.textContent = destination.americanName;
      if (view.kind === 'challenge') context('Défi accepté', ['Défi simulé accepté. Aucun match réel ni progression.', d.teams.find(t => t.id === view.challenge.opponentId).name]);
      else {
        context('Équipes', d.teams.length ? ['Équipes fictives disponibles'] : ['Équipes fictives disponibles', 'Aucune équipe disponible.']);
        for (const team of d.teams) button(team.name, `team:${team.id}`, true);
      }
    }
  }
  // One stable listener, no per-render closures on buttons which are removed.
  panel.addEventListener('click', event => {
    const node=event.target.closest('button[data-focus-key]');
    if(!node||!panel.contains(node)||node.disabled)return;
    const key=node.dataset.focusKey;
    if(key==='group:all')closeGroup();
    else if(key.startsWith('region:'))transition(navigation.selectRegion(key.slice(7)));
    else if(key.startsWith('destination:'))transition(navigation.selectDestination(key.slice(12)),null,true);
    else if(key.startsWith('team:'))transition(navigation.selectOpponent(key.slice(5)),null,true);
  });
  function targetOf(node) {
    const marker = node?.closest('[data-item]');
    if (marker && markers.contains(marker)) return `item:${marker.dataset.item}`;
    const region = node?.closest('[data-region]');
    if (region && geometry.contains(region)) return `region:${region.dataset.region}`;
    return null;
  }
  function selectTarget(target) {
    if (target.startsWith('region:')) { transition(navigation.selectRegion(target.slice(7))); return; }
    const item = items.find(i => i.id === target.slice(5));
    if (!item) return;
    if (item.count === 1) { transition(navigation.selectDestination(item.memberIds[0]), null, true); return; }
    const state = navigation.getState();
    const resolution = resolveCluster(item, regionCandidates(repository, navigation, item.regionId), state.camera);
    if (resolution.kind === 'zoom') { transition(navigation.applyRegionCamera(resolution.camera)); return; }
    groupMembers = item.memberIds; groupKey = `item:${item.id}`; draw(); title.focus(); status('Groupe : sélectionner une destination dans la liste.');
  }
  const interaction = bindMapInteraction(map, {
    hitTest: (x, y) => targetOf(document.elementFromPoint(x, y)),
    keyboardTarget: targetOf, select: selectTarget,
    pan: d => navigation.pan(d), zoom: (p, f) => navigation.zoomAt(p, f), render: drawMap,
  });
  function hover(event) {
    const id = event.target.closest('[data-item]')?.dataset.item;
    const item = items.find(i => i.id === id && i.count === 1);
    hovered = event.type === 'pointerover' ? item?.memberIds[0] ?? null : null; drawLabels();
  }
  markers.addEventListener('pointerover', hover); markers.addEventListener('pointerout', hover);
  for (const node of [markers, panel]) {
    node.addEventListener('focusin', drawLabels);
    node.addEventListener('focusout', () => queueMicrotask(drawLabels));
  }
  window.addEventListener('blur', () => interaction.cancel());
  function closeGroup() {
    interaction.cancel(); const key = groupKey, first = groupMembers?.[0]; clearGroup(); draw();
    if (!focusKey(key) && !focusKey(first ? `destination:${first}` : null)) title.focus();
    status('Toutes les destinations de la région.');
  }
  $('back').addEventListener('click', () => {
    const view = navigation.getState().view;
    if (view.kind === 'region' && groupMembers) { closeGroup(); return; }
    transition(navigation.back(), backFocusKey(view), view.kind === 'destination' || view.kind === 'challenge');
  });
  $('show-roads').addEventListener('change', () => drawMap(false));
  $('profile').addEventListener('change',()=>{artwork?.retry();drawMap()});
  $('frame').addEventListener('change',()=>{artwork?.retry();drawMap()});
  $('retry-art').addEventListener('click',()=>{artwork?.retry();drawMap()});
  window.addEventListener('pagehide',()=>{artwork?.cancel();artwork?.clear()});
  $('mode').addEventListener('change', () => { interaction.cancel(); navigation.setMode($('mode').value); draw(); });
  $('scenario').addEventListener('change', () => transition(navigation.setScenario(createPilotScenario(repository, $('scenario').value))));
  $('reset').addEventListener('click', () => transition(navigation.reset()));
  $('controls').addEventListener('click', event => {
    const action = event.target.closest('[data-camera]')?.dataset.camera;
    if (!action) return;
    interaction.cancel();
    const { width, height } = navigation.getState().camera.viewport;
    if (action === 'in' || action === 'out') navigation.zoomAt({ x: width / 2, y: height / 2 }, action === 'in' ? 1.25 : 0.8);
    else if (action === 'fit') navigation.recenter();
    else navigation.pan({ x: action === 'left' ? -80 : action === 'right' ? 80 : 0, y: action === 'up' ? -80 : action === 'down' ? 80 : 0 });
    drawMap();
  });
  new ResizeObserver(() => {
    const next = viewport(), current = navigation.getState().camera.viewport;
    if (next.width === current.width && next.height === current.height) return;
    interaction.cancel(); navigation.resize(next); drawMap();
  }).observe(map);
  status(artwork?'Chargement des ressources RUN…':'Rendu géographique provisoire — équipes et défi simulés.'); draw();
}
start().catch(error => {
  status(`World Lab indisponible : ${error.message}. Générer le corpus avec pnpm run build:world.`);
  document.body.dataset.artRecovery = 'true';
  const retry = $('retry-art');
  retry.textContent = 'Relancer le Lab';
  // A bootstrap failure may have happened before the artwork retry listener was bound.
  retry.addEventListener('click', event => { event.stopImmediatePropagation(); location.reload(); }, {capture:true, once:true});
});
