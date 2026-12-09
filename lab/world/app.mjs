import { WorldRepository } from '../../dist/world/repository.js';
import { Navigation } from '../../dist/world/navigation.js';
import { createPilotScenario } from '../../dist/world/simulation.js';
import { resolveCluster } from '../../dist/world/density.js';
import { renderMap, regionCandidates } from './renderer.mjs';
import { bindMapInteraction } from './interaction.mjs';

const $ = id => document.getElementById(id);
const map = $('map'), geometry = $('geometry'), markers = $('markers'), panel = $('panel-body'), title = $('panel-title');
const status = message => { $('status').textContent = message; };
const reasons = { 'region-locked': 'Région verrouillée dans ce scénario.', 'destination-locked': 'Destination verrouillée dans ce scénario.', 'no-teams': 'Aucune équipe disponible.', 'invalid-opponent': 'Adversaire non disponible.' };
function text(message) { const p = document.createElement('p'); p.textContent = message; panel.append(p); }
function button(label, action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', action); panel.append(b); }
function viewport() { return { width: Math.max(1, map.clientWidth), height: Math.max(1, map.clientHeight) }; }
async function start() {
  // Generated from the pinned sources; missing or incompatible input must fail visibly.
  const { pilotSchema, pilot } = await import('./assets/geometry/pilot.mjs');
  if (pilotSchema !== 1) throw new Error('Version du corpus de diagnostic incompatible.');
  const repository = new WorldRepository(pilot);
  const navigation = new Navigation(repository, createPilotScenario(repository, 'S01'), viewport());
  let items = [], previousRegion = null, groupMembers = null;
  function drawMap() {
    const { view, camera } = navigation.getState();
    const regionId = view.kind === 'region' ? view.regionId : null;
    const history = regionId && regionId === previousRegion ? items.map(i => i.memberIds) : [];
    items = renderMap(geometry, markers, repository, navigation, history);
    previousRegion = regionId;
    $('zoom').textContent = `×${camera.zoom.toFixed(2)}`;
  }
  function transition(result) {
    interaction.cancel();
    if (!result.ok) { status(reasons[result.reason] ?? `Action indisponible : ${result.reason}`); return; }
    groupMembers = null; status('Rendu géographique provisoire — équipes et défi simulés.'); draw(); title.focus();
  }
  function draw() {
    const { view, mode } = navigation.getState();
    $('back').disabled = view.kind === 'world'; $('lab-controls').hidden = mode !== 'lab';
    panel.replaceChildren(); drawMap();
    if (view.kind === 'world') {
      title.textContent = 'Monde';
      for (const r of navigation.getRegions()) {
        const region = repository.getRegion(r.regionId);
        button(`${region.name} — ${r.access === 'accessible' ? 'accessible' : 'verrouillée'}`, () => transition(navigation.selectRegion(r.regionId)));
      }
    } else if (view.kind === 'region') {
      title.textContent = repository.getRegion(view.regionId).name;
      const list = navigation.getDestinationsForRegion();
      if (groupMembers) button('Toutes les destinations', () => { groupMembers = null; draw(); title.focus(); });
      if (!list.length) text('Aucune destination pilote dans cette région.');
      for (const d of list) {
        if (groupMembers && !groupMembers.includes(d.destinationId)) continue;
        const destination = repository.getDestination(d.destinationId);
        button(`${destination.americanName} — ${d.access === 'locked' ? 'verrouillée' : 'accessible'}`, () => transition(navigation.selectDestination(d.destinationId)));
      }
    } else {
      const destination = repository.getDestination(view.destinationId), d = navigation.getDestination();
      title.textContent = destination.americanName;
      if (view.kind === 'challenge') { text('Défi simulé accepté. Aucun match réel ni progression.'); text(d.teams.find(t => t.id === view.challenge.opponentId).name); }
      else {
        text('Équipes fictives disponibles');
        if (!d.teams.length) text('Aucune équipe disponible.');
        for (const team of d.teams) button(team.name, () => transition(navigation.selectOpponent(team.id)));
      }
    }
  }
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
    if (item.count === 1) { transition(navigation.selectDestination(item.memberIds[0])); return; }
    const state = navigation.getState();
    const resolution = resolveCluster(item, regionCandidates(repository, navigation, item.regionId), state.camera);
    if (resolution.kind === 'zoom') { transition(navigation.applyRegionCamera(resolution.camera)); return; }
    groupMembers = item.memberIds; draw(); title.focus(); status('Groupe : sélectionner une destination dans la liste.');
  }
  const interaction = bindMapInteraction(map, {
    hitTest: (x, y) => targetOf(document.elementFromPoint(x, y)),
    keyboardTarget: targetOf, select: selectTarget,
    pan: d => navigation.pan(d), zoom: (p, f) => navigation.zoomAt(p, f), render: drawMap,
  });
  window.addEventListener('blur', () => interaction.cancel());
  $('back').addEventListener('click', () => transition(navigation.back()));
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
  status('Rendu géographique provisoire — équipes et défi simulés.'); draw();
}
start().catch(error => { status(`World Lab indisponible : ${error.message}. Générer le corpus avec pnpm run build:world.`); });
