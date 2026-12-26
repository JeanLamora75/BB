import {createTavernView} from './tavern.mjs';
import {createShopView} from './shop.mjs';
import { renderTravelRoutes, renderV3TravelRoutes } from '../../dist/world/presentation/road-layer.mjs';
import { WorldRepository } from '../../dist/world/repository.js';
import { Navigation } from '../../dist/world/navigation.js';
import { resolveCluster } from '../../dist/world/density.js';
import { renderMap, regionCandidates, renderRegionalLabels } from '../../dist/world/presentation/renderer.mjs';
import { bindMapInteraction } from '../../dist/world/presentation/interaction.mjs';
import { markerFocusKey, backFocusKey } from '../../dist/world/presentation/labels.mjs';
import { Artwork, validateBootstrap, presentationBounds, verifiedBlob } from '../../dist/world/presentation/asset-loader.mjs';

import { V3Artwork } from '../../dist/world/presentation/v3-artwork.mjs';
const $ = id => document.getElementById(id);
const isFounding = new URLSearchParams(location.search).get('founding') === '1' && window.parent!==window;
const isLab = new URLSearchParams(location.search).get('lab') === '1';
const isTravelQualification = isLab && new URLSearchParams(location.search).get('qualification') === 'travel';
document.body.dataset.worldContext = isLab ? 'lab' : 'official';
document.body.dataset.travelQualification = String(isTravelQualification);
if (isTravelQualification) {
  const style=document.createElement('style');
  style.textContent=`
    body[data-travel-qualification="true"] #map.v3-covered #geometry .territory {fill:transparent!important;stroke:transparent!important}
    body[data-travel-qualification="true"] #panel select,
    body[data-travel-qualification="true"] #panel button {background:#f4e5c4!important;color:#302217!important;border:1px solid #79552f!important;font-size:15px!important;min-height:36px;width:100%;box-sizing:border-box}
    body[data-travel-qualification="true"] #panel button:not(:disabled) {background:#742b28!important;color:#fff3d4!important;cursor:pointer}
    body[data-travel-qualification="true"] #panel button:disabled {opacity:.55}
    body[data-travel-qualification="true"] #panel {min-width:300px}
    body[data-travel-qualification="true"] #panel-body {font-size:15px;line-height:1.45}
    body[data-travel-qualification="true"] header a {color:#ffe0a0}
    [data-qualification-state="origin"] {filter:drop-shadow(0 0 5px #fff)}
    [data-qualification-state="linked"] {filter:drop-shadow(0 0 5px #ffcf52)}
    [data-qualification-state="possible"] {filter:drop-shadow(0 0 5px #55e783)}
    [data-qualification-state="blocked"] {opacity:.55;filter:grayscale(.85)}
  `;
  document.head.append(style);
}
document.body.dataset.founding = String(isFounding);
if (!isLab && !isFounding && window.parent !== window) {
  document.body.dataset.worldPlayer = 'true';
  document.title = 'Roughby — Monde / Voyages';
  document.querySelector('h1 .wm-atlas-title').textContent = 'Monde / Voyages';
  const heading = document.createElement('h1');
  heading.className = 'wm-player-heading';
  heading.textContent = 'Monde / Voyages';
  document.querySelector('header').prepend(heading);
  const controls = $('controls');
  const overview = document.createElement('button');
  overview.type = 'button';
  overview.dataset.camera = 'overview';
  overview.className = 'wm-compact';
  overview.setAttribute('aria-label', 'Vue générale du monde');
  overview.title = 'Vue générale du monde';
  // Inline functional icon avoids dependency on the embedded static asset route.
  const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
  icon.setAttribute('viewBox','0 0 24 24');
  icon.setAttribute('aria-hidden','true');
  const outline = document.createElementNS(icon.namespaceURI,'path');
  outline.setAttribute('d','M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16');
  outline.setAttribute('fill','none');
  outline.setAttribute('stroke','currentColor');
  outline.setAttribute('stroke-width','1.8');
  outline.setAttribute('stroke-linejoin','round');
  icon.append(outline);
  overview.append(icon);
  controls.append(overview);

}
// Geographic consultation only: open means a map can be inspected, not that
// the club has unlocked a region or may travel there.
function geographicView(repository) {
  return { id: 'geography-only', accessibleRegionIds: repository.getRegions().map(r => r.regionId),
    lockedDestinationIds: [], teams: [] };
}
if (isLab) {
  document.title = 'BB World Lab — Simulation';
  $('mode-control').hidden = isTravelQualification;
  const qualificationLink = document.createElement('a');
  const qualificationUrl = new URL(location.href);
  if (isTravelQualification) qualificationUrl.searchParams.delete('qualification');
  else qualificationUrl.searchParams.set('qualification','travel');
  qualificationLink.href = qualificationUrl.href;
  qualificationLink.textContent = isTravelQualification ? 'Retour au World Lab' : 'Qualification des voyages';
  document.querySelector('header').append(qualificationLink);
  if (isTravelQualification) document.title = 'BB World Lab — Qualification des voyages';
  document.querySelectorAll('.wm-brand p span').forEach(node => { node.textContent = 'Simulation — aucun effet sur le jeu'; });
} else {
  document.querySelector('h1 .wm-lab-title').textContent = 'Atlas du Monde';
}
const map = $('map'), geometry = $('geometry'), markers = $('markers'), panel = $('panel-body'), title = $('panel-title');
const status = message => {
  $('status').textContent = isLab ? message : message.replace(' · défi simulé', ' · consultation géographique');
  // Only successful unqualified RUN notices can disappear visually in player World.
  const routine = /^RUN R00 — (?:eco|standard|hd)(?: avec cadre)? · défi simulé$/.test(message);
  $('status').dataset.routine = String(routine);
  $('status').dataset.playerWarning = String(/indisponible|erreur|échec|impossible|profil réduit/i.test(message));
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
function button(label, key, primary = false, disabled = false) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.dataset.focusKey = key;
  b.disabled = disabled;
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
  state.textContent = isLab ? (accessible ? 'Accessible' : 'Verrouillée') : 'Voir';
  b.append(icon, label, state);
  panel.append(b);
}
function viewport() { return { width: Math.max(1, map.clientWidth), height: Math.max(1, map.clientHeight) }; }
async function readTravelOptions() {
  if (isLab || isFounding) return null;
  try {
    const response=await fetch('/api/club/travel/options',{credentials:'same-origin',cache:'no-store'});
    if(!response.ok)return null;
    return await response.json();
  } catch { return null; }
}
async function readPendingTravel(){
  if(isLab||isFounding)return null;
  const response=await fetch('/api/club/travel/pending',{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw Error('Impossible de récupérer le voyage en cours.');
  return response.json();
}
async function readTravelSummary(){
 const response=await fetch('/api/club/travel/summary',{credentials:'same-origin',cache:'no-store'});
 if(!response.ok)throw Error('Bilan du voyage indisponible');
 return response.json();
}
async function start() {
  const createTravelModal = !isLab && !isFounding ? (await import('./travel-modal.mjs')).createTravelModal : null;
  // Generated from the pinned sources; missing or incompatible input must fail visibly.
  const { pilotSchema, pilot } = await import('../../data/world/geography/pilot.mjs');
  if (pilotSchema !== 1) throw new Error('Version du corpus de diagnostic incompatible.');
  // Explicit diagnostic fixture only; a normal startup requires the approved RUN.
  const diagnostic=document.documentElement.dataset.diagnostic==='true';
  const base=diagnostic?null:new URL('./assets/',import.meta.url);
  const boot=diagnostic?null:validateBootstrap(await (async()=>{const r=await fetch(new URL('manifest.json',base),{cache:'no-store'});if(!r.ok)throw Error('manifeste RUN absent');return r.json()})());
  const framed=boot?{...pilot,regions:pilot.regions.map(r=>{const a=boot.assets[boot.profiles.standard.maps[r.regionId].fund], [x,y,width,height]=a.viewBounds;return {...r,viewBounds:{x,y,width,height},assetIds:Object.values(boot.profiles).map(p=>p.maps[r.regionId].fund)}})}:pilot;
  const repository = new WorldRepository(framed);
  const demoScenario = isLab ? (await import('../../lab/world/demo.mjs')).demoScenario : null;
  const navigation = new Navigation(repository, isLab && !isTravelQualification ? demoScenario(repository, 'S01') : geographicView(repository), viewport());
  let qualificationOrigin = null;
  let qualificationConnections = null, qualificationCandidate = null, qualificationError = '';
  if (isTravelQualification) {
    try {
      const response = await fetch(new URL('../../data/world/networks/candidates/T2/travel-candidate.json',import.meta.url));
      if (!response.ok) throw Error('Réseau fonctionnel indisponible');
      const candidate = await response.json();
      if(candidate.schema!=='bb-travel-candidate-v1'||!Array.isArray(candidate.connections)) throw Error('Réseau fonctionnel incompatible');
      qualificationCandidate = candidate;
      qualificationConnections = [...candidate.connections];
      try { const saved=JSON.parse(localStorage.getItem('bb-travel-qualification-v1')||'null'); if(saved?.networkSha256===candidate.networkSha256&&Array.isArray(saved.connections)) qualificationConnections=saved.connections; } catch {}
    } catch(error) { qualificationError = error.message; }
  }
  let travelOptions=await readTravelOptions();
  const tavernView=createTavernView({map:document.querySelector('.map-section'),onPurchase:result=>{if(travelOptions)travelOptions.treasury=result.treasury;if(window.parent!==window)window.parent.postMessage({type:'roughby:travel-settled'},location.origin);}});
  const shopView=createShopView({map:document.querySelector('.map-section'),onPurchase:result=>{if(travelOptions)travelOptions.treasury=result.treasury;if(window.parent!==window)window.parent.postMessage({type:'roughby:travel-settled'},location.origin);}});
  let confirmingDestinationId=null;
  let travelBusy=false, travelResult=null, departureCommand=null, choiceCommand=null, travelMessage='';
  if(travelOptions&&!isLab&&!isFounding){
    try{
      const pending=await readPendingTravel();
      travelResult=pending?.travel??(travelOptions.unacknowledgedTravelId?(await readTravelSummary()).travel:null);
      if(pending?.csrf)travelOptions.csrf=pending.csrf;
      if(travelResult)travelMessage='Reprise du voyage en cours.';
      else if(travelOptions.pendingTravelId)travelOptions=await readTravelOptions();
    }catch(error){
      travelMessage=error.message;
      travelOptions={...travelOptions,destinations:(travelOptions.destinations??[]).map(d=>({...d,available:false}))};
    }
  }
  let immersiveModal=null,advanceCommand=null,presenceTimer=null,presenceBusy=false;
  let currentDestination=repository.getDestination(travelResult?.currentDestinationId??travelOptions?.currentDestinationId)??null;
  let adjacentIds=new Set((travelOptions?.destinations??[]).map(d=>d.id));
  const destinationOption=id=>travelOptions?.destinations?.find(d=>d.id===id);
  const travelAvailable=id=>!travelBusy&&travelResult?.status!=='pending_choice'&&!travelOptions?.pendingTravelId&&destinationOption(id)?.available===true;
  const travelLabel = id => id === currentDestination?.id ? 'Position actuelle' : adjacentIds.has(id) ? (travelAvailable(id)?'Connexion directe — voyage disponible':'Connexion directe — voyage indisponible') : 'Voyage direct interdit';
  const playerTravelView = document.body.dataset.worldPlayer === 'true';
  function playerBoundsFor(regionId) {
    const region=repository.getRegion(regionId);
    const b=region.viewBounds??region.geometryBounds;
    const x=Math.min(0,b.x),y=Math.min(0,b.y);
    return {x,y,width:Math.max(1448,b.x+b.width)-x,height:Math.max(1086,b.y+b.height)-y};
  }
  function fitTravelDestinations() {
    if (!currentDestination) return;
    if (playerTravelView) navigation.setPresentationBounds(playerBoundsFor(navigation.getState().view.regionId));
    const {camera} = navigation.getState();
    const points = [currentDestination,...(playerTravelView?[...adjacentIds].map(id=>repository.getDestination(id)).filter(Boolean):[])];
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const {width,height}=camera.viewport;
    const baseScale=camera.scale/camera.zoom;
    const padding=Math.min(100,width*.18,height*.18);
    const scale=Math.min((width-2*padding)/Math.max(1,maxX-minX),(height-2*padding)/Math.max(1,maxY-minY));
    const zoom=playerTravelView?Math.min(6,scale/baseScale):3;
    const center={x:(minX+maxX)/2,y:(minY+maxY)/2};
    navigation.applyRegionCamera(new camera.constructor(camera.bounds,camera.viewport,camera.kind,center,zoom));
  }
  if (currentDestination && navigation.selectRegion(currentDestination.regionId).ok) fitTravelDestinations();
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
  function drawLabels() {
    if (drawing) return;
    renderRegionalLabels(geometry, repository, navigation, items, priorityId(), document.body.dataset.worldPlayer === 'true');
    if (document.body.dataset.worldPlayer !== 'true' || !currentDestination) return;
    const names = new Map(items.filter(i => i.count === 1).map(i => {
      const id = i.memberIds[0];
      return [repository.getDestination(id).americanName, id];
    }));
    for (const label of geometry.querySelectorAll('.label-destination')) {
      const id = names.get(label.textContent);
      if (!id) continue;
      const access = id === currentDestination.id ? 'current' : travelAvailable(id) ? 'reachable' : 'remote';
      label.dataset.travelAccess = access;
      const selected = id !== currentDestination.id && id === (confirmingDestinationId ?? navigation.getState().view.destinationId) && travelAvailable(id);
      label.dataset.travelSelected = String(selected);
      const plaque = label.previousElementSibling;
      if (plaque?.localName === 'path') {
        plaque.dataset.travelAccess = access;
        plaque.dataset.travelSelected = String(selected);
        const shadow = plaque.previousElementSibling;
        if (shadow?.localName === 'path') shadow.dataset.travelAccess = access;
      }
    }
  }
  const artwork=boot?new Artwork(boot,base,$('artwork'),status,()=>{if(!drawing)drawMap(false)}):null;
  const cartography=$('cartography'), v3Status=$('v3-status');
  let v3=null,modeGeneration=0,v3Symbols={},symbolController=null;
  let v3RouteGeometry=null, v3RouteRequest=null;
  function loadV3RouteGeometry(){
    if((document.body.dataset.worldPlayer!=='true'&&!isTravelQualification)||v3RouteRequest)return;
    v3RouteRequest=fetch(isTravelQualification?new URL('../../data/world/networks/candidates/T2/T2-vue-active.json',import.meta.url):new URL('v3/route-geometry.json',base)).then(response=>{
      if(!response.ok)throw Error('Géométrie V3 indisponible');
      return response.json();
    }).then(network=>{
      if(network.schema!=='GEN06.5-T2-active-view-v1'||!network.nodes||!Array.isArray(network.edges))throw Error('Géométrie V3 incompatible');
      v3RouteGeometry=network;
      if(v3?.ready&&!drawing)drawMap(false);
    }).catch(error=>console.warn('WorldMap : surlignage V3 indisponible',error));
  }
  function releaseV3Symbols(){symbolController?.abort();symbolController=null;for(const x of Object.values(v3Symbols))URL.revokeObjectURL(x.url);v3Symbols={}}
  async function loadV3Symbols(){
    const ctl=new AbortController();symbolController=ctl;const pending={};
    try{for(const [cat,expected] of Object.entries({M:'496b88fb32ab0d6f0195edc4ff8872d49971bab6f8885871631af11f5bdb0f19',V:'9e10deb79b7f320084928b7b9e36935736f442338f8c7b955a3d3b9cc6536c15',P:'a3d080a8ae05cf211c65edba6342c1526896ca7d2dd1afeee122c8d52dd7f8f1'})){
      const a=boot.assets[boot.profiles.hd.markers['B04-'+cat+'01']];if(a.sha256!==expected)throw Error('Marqueur B04 incompatible');
      const blob=await verifiedBlob(base,a,ctl.signal);if(ctl.signal.aborted)throw new DOMException('Obsolete','AbortError');
      const url=URL.createObjectURL(blob);pending[cat]={asset:a,url};const image=new Image();image.src=url;await image.decode();if(image.naturalWidth!==a.width||image.naturalHeight!==a.height)throw Error('Dimensions B04 incompatibles');
    }if(ctl.signal.aborted)throw new DOMException('Obsolete','AbortError');v3Symbols=pending;return true
    }catch(e){for(const x of Object.values(pending))URL.revokeObjectURL(x.url);if(!ctl.signal.aborted)v3.fail(e);return false}
  }
  if(cartography){
    cartography.value='v3';
    cartography.disabled=true;
    if(artwork)v3=new V3Artwork(new URL('v3/',base),$('v3-artwork'),{
      onFrame:()=>{if(!drawing&&v3?.ready)refreshV3Symbols()},
      onReady:()=>{loadV3RouteGeometry();v3Status.textContent='Cartographie standard';map.dataset.cartography='v3';if(!drawing)drawMap(false);map.removeAttribute('data-initial-loading')},
      onError:error=>{releaseV3Symbols();modeGeneration++;delete map.dataset.cartography;v3Status.textContent='Cartographie standard indisponible — rendu de secours : '+error.message;map.removeAttribute('data-initial-loading');if(!drawing)drawMap(true)}
    });
  }
  async function startStandardMap(){
    if(!v3){v3Status.textContent='Cartographie standard indisponible — rendu de secours';map.removeAttribute('data-initial-loading');return}
    const generation=++modeGeneration;
    v3Status.textContent='Cartographie standard — chargement…';
    releaseV3Symbols();
    if(await loadV3Symbols()&&generation===modeGeneration&&await v3.enable()&&generation===modeGeneration)drawMap();
  }
  if(artwork)window.bbWorldDiagnostics=()=>({...artwork.getDiagnostics(),v3:v3?.diagnostics(),navigation:{view:navigation.getState().view,scenarioId:navigation.getState().scenarioId,camera:navigation.getState().camera.getMatrix(),zoom:navigation.getState().camera.zoom}});
  // Enlarged V3 display widths (R6-B baseline retained), projected using the actual published level.
  // Keep the historical 44 CSS px interaction target and label collision policy.
  function v3MarkerArt(camera){
    const widths=[{M:44},{M:80,V:55},{M:120,V:85,P:60},{M:150,V:110,P:75}],f=[.125,.25,.5,1];
    const a=v3.active.level,b=v3.pending?.level??a,t=v3.blend;
    const projected=(i,cat)=>(widths[i][cat]??0)*camera.getMatrix().a/(7.226519337016574*f[i]);
    return Object.fromEntries(Object.entries(v3Symbols).map(([cat,s])=>{
      const x=projected(a,cat),y=projected(b,cat),opacity=(x>0?1:0)*(1-t)+(y>0?1:0)*t;
      return [cat,{...s,opacity,asset:{...s.asset,cssWidth:x*(1-t)+y*t}}];
    }));
  }
  function refreshV3Symbols(){
    const art=v3MarkerArt(navigation.getState().camera);
    for(const node of markers.querySelectorAll('[data-art-category]')){
      const s=art[node.dataset.artCategory];if(!s)continue;
      node.style.setProperty('--symbol-width',s.asset.cssWidth+'px');
      node.style.setProperty('--symbol-height',(s.asset.height*s.asset.cssWidth/s.asset.width)+'px');
      node.style.setProperty('--symbol-opacity',String(s.opacity));
    }
  }
  function drawMap(load=true) {
    drawing = true;
    const active = document.activeElement, oldItem = markers.contains(active) ? items.find(i => i.id === active.dataset.item) : null;
    const { view } = navigation.getState();
    let { camera } = navigation.getState();
    const regionId = view.kind === 'region' || (document.body.dataset.worldPlayer === 'true' && view.kind === 'destination') ? view.regionId : null;
    const mapId = view.kind === 'world' ? 'R00' : view.regionId;
    const history = regionId && regionId === previousRegion ? items.map(i => i.memberIds) : [];
    if(artwork){
      if(load && (!v3 || (!v3.enabled && !map.hasAttribute('data-initial-loading'))))void artwork.show(mapId,$('profile').value,$('frame').checked,camera,window.devicePixelRatio,navigator.connection);
      const frame=artwork.presentationFrame;
      const bounds=(playerTravelView||isTravelQualification) && view.kind!=='world'?playerBoundsFor(view.regionId):frame?.mapId===mapId?presentationBounds(frame):null;
      const result=navigation.setPresentationBounds(bounds);
      if(!result.ok && !playerTravelView && !isTravelQualification)throw Error('Cadrage décoratif incompatible');
      if(!result.ok)console.warn('[WorldMap] Cadrage décoratif incompatible : caméra conservée');
      camera=result.state.camera;
      artwork.paint(camera);
    }
    if(v3?.enabled)v3.update(camera,window.devicePixelRatio,$('show-roads').checked);
    items = renderMap(geometry, markers, repository, navigation, history, v3?.ready?v3MarkerArt(camera):artwork?.markerArt, !v3?.ready && $('show-roads').checked, document.body.dataset.worldPlayer === 'true' || isTravelQualification, isTravelQualification && qualificationOrigin ? [qualificationOrigin,...(qualificationConnections??[]).filter(c=>c.origin===qualificationOrigin).map(c=>c.destination)] : currentDestination ? [currentDestination.id,...adjacentIds] : []);
    if (isTravelQualification) {
      let layer = geometry.querySelector('[data-qualification-routes]');
      if (!layer) { layer = document.createElementNS('http://www.w3.org/2000/svg','g'); layer.setAttribute('data-qualification-routes',''); layer.setAttribute('pointer-events','none'); geometry.insertBefore(layer,geometry.querySelector('[data-label-layer]')); }
      const routes = (qualificationConnections??[]).filter(c=>c.origin===qualificationOrigin);
      if(v3?.ready && v3RouteGeometry && qualificationOrigin) renderV3TravelRoutes(layer,camera.getMatrix(),v3RouteGeometry,qualificationOrigin,routes.map(c=>c.destination),null,new Map(routes.map(c=>[c.destination,c.segments])));
      else layer.replaceChildren();
      const linked=new Set(routes.map(c=>c.destination)), reachable=qualificationOrigin?qualificationReach(qualificationOrigin):new Set();
      const byId=new Map(items.map(item=>[item.id,item]));
      for(const node of markers.children){
        const item=byId.get(node.dataset.item);
        if(!qualificationOrigin||item?.count!==1)continue;
        const id=item.memberIds[0];
        node.dataset.qualificationState=id===qualificationOrigin?'origin':linked.has(id)?'linked':reachable.has(id)?'possible':'blocked';
      }
    }
    if (document.body.dataset.worldPlayer === 'true') {
      let routeLayer = geometry.querySelector('[data-travel-routes]');
      if (!routeLayer) {
        routeLayer = document.createElementNS('http://www.w3.org/2000/svg','g');
        routeLayer.setAttribute('data-travel-routes','');
        routeLayer.setAttribute('aria-hidden','true');
        routeLayer.setAttribute('pointer-events','none');
        geometry.insertBefore(routeLayer,geometry.querySelector('[data-label-layer]'));
      }
      if (currentDestination && view.kind !== 'world') {
        const targets=[...adjacentIds].filter(travelAvailable),selected=confirmingDestinationId ?? view.destinationId;
        if(v3?.ready){
          if(v3RouteGeometry)renderV3TravelRoutes(routeLayer,camera.getMatrix(),v3RouteGeometry,currentDestination.id,targets,selected,new Map(targets.map(id=>[id,destinationOption(id)?.routeSegments])));
          else routeLayer.replaceChildren();
        }else if(targets.some(id=>Array.isArray(destinationOption(id)?.routeSegments)))routeLayer.replaceChildren();
        else renderTravelRoutes(routeLayer,camera.getMatrix(),currentDestination.id,targets,selected);
      } else routeLayer.replaceChildren();
      const byId = new Map(items.map(item => [item.id, item]));
      for (const node of markers.children) {
        const item = byId.get(node.dataset.item) ?? (view.kind === 'destination' ? items[0] : null);
        const ids = item?.memberIds ?? [];
        node.dataset.travelAccess = !currentDestination ? 'unknown' :
          ids.includes(currentDestination.id) ? 'current' :
          ids.some(id => travelAvailable(id)) ? 'reachable' :
          ids.some(id => adjacentIds.has(id)) ? 'unavailable' : 'remote';
        node.dataset.travelSelected = String(ids.some(id => id !== currentDestination?.id && id === (confirmingDestinationId ?? view.destinationId) && travelAvailable(id)));
        const showCrest = node.dataset.travelAccess === 'current' && ids.length === 1;
        if (showCrest) {
          if (!node.querySelector('.wm-team-crest')) {
            const crest = document.createElement('img');
            crest.className = 'wm-team-crest';
            crest.alt = '';
            crest.src = '/api/club-emblem';
            crest.addEventListener('error', () => { crest.hidden = true; }, {once:true});
            node.append(crest);
          }
          node.setAttribute('aria-label', 'Position actuelle de votre équipe : ' + currentDestination.americanName);
        } else node.querySelector('.wm-team-crest')?.remove();

      }
    }
    previousRegion = regionId; hovered = null;
    if (oldItem && regionId && !focusKey(markerFocusKey(oldItem, items)) && !focusKey(`destination:${oldItem.memberIds[0]}`)) title.focus({ preventScroll: true });
    drawing = false; drawLabels();
    $('zoom').textContent = `×${camera.zoom.toFixed(2)}`;
  }
  function clearGroup() { groupMembers = null; groupKey = null; }
  function focusArrival(result){
    if(result.status!=='completed'||!currentDestination)return;
    clearGroup();
    while(navigation.getState().view.kind!=='world'){
      if(!navigation.back().ok)return;
    }
    if(navigation.selectRegion(currentDestination.regionId).ok){
      fitTravelDestinations();
      if(playerTravelView)status('');
    }
  }
  async function exploreArrival(){
    if(travelBusy||travelResult?.status!=='completed')return;
    travelBusy=true;draw();
    try{
      const refreshed=await readTravelOptions();
      if(!refreshed)throw Error('Impossible de récupérer les destinations. Réessayez.');
      const destination=repository.getDestination(refreshed.currentDestinationId);
      if(!destination||refreshed.pendingTravelId)throw Error('Position ou état du voyage indisponible.');
      travelOptions=refreshed;currentDestination=destination;
      adjacentIds=new Set(refreshed.destinations.map(d=>d.id));
      focusArrival(travelResult);
      travelResult=null;travelMessage='';confirmingDestinationId=null;
    }catch(error){travelMessage=error.message;}
    finally{travelBusy=false;draw();title.focus();}
  }
  async function submitDeparture(id){
    if(travelBusy||(!departureCommand&&(confirmingDestinationId!==id||!travelAvailable(id))))return;
    if(departureCommand&&departureCommand.destinationId!==id)return;
    departureCommand??={destinationId:id,commandId:crypto.randomUUID()};
    travelBusy=true;travelMessage='';draw();
    try{
      const response=await fetch('/api/club/travel',{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body:new URLSearchParams({...departureCommand,csrf:travelOptions.csrf})});
      const result=await response.json();
      if(!response.ok){
        if(result.definitive===true)departureCommand=null;
        throw Error(result.error||'Voyage indisponible');
      }
      departureCommand=null;confirmingDestinationId=null;travelResult=result;
      travelMessage=result.status==='pending_choice'?'Voyage en attente de résolution.':'Voyage terminé.';
      if(window.parent!==window)window.parent.postMessage({type:'roughby:travel-settled'},location.origin);
      const refreshed=await readTravelOptions();
      travelOptions=refreshed??{csrf:travelOptions?.csrf,treasury:result.treasury,destinations:[],pendingTravelId:result.status==='pending_choice'?result.travelId:null};
      currentDestination=repository.getDestination(refreshed?.currentDestinationId??result.currentDestinationId)??null;
      adjacentIds=new Set((travelOptions?.destinations??[]).map(d=>d.id));
      focusArrival(result);
    }catch(error){
      travelMessage=departureCommand?'Résultat non confirmé. Réessayez la même commande.':error.message;
    }finally{travelBusy=false;draw();}
  }
  async function submitTravelChoice(code){
    if(travelBusy||travelResult?.status!=='pending_choice')return;
    if(!travelResult.choices.some(c=>c.code===code&&c.available))return;
    if(choiceCommand&&choiceCommand.choiceCode!==code)return;
    choiceCommand??={travelId:travelResult.travelId,version:travelResult.version,choiceCode:code,commandId:crypto.randomUUID()};
    travelBusy=true;travelMessage='';draw();
    try{
      const response=await fetch('/api/club/travel/resolve',{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/x-www-form-urlencoded'},
        body:new URLSearchParams({...choiceCommand,csrf:travelOptions?.csrf??''})});
      const result=await response.json();
      if(!response.ok){
        if(result.definitive===true){
          choiceCommand=null;
          const pending=await readPendingTravel();
          travelResult=pending.travel??(travelResult?.narrative?(await readTravelSummary()).travel:null);
          if(pending.csrf&&travelOptions)travelOptions.csrf=pending.csrf;
          const refreshed=await readTravelOptions();
          if(refreshed){travelOptions=refreshed;currentDestination=repository.getDestination(refreshed.currentDestinationId)??null;adjacentIds=new Set(refreshed.destinations.map(d=>d.id));}
        }
        throw Error(result.error||'Choix indisponible');
      }
      choiceCommand=null;travelResult=result;
      travelMessage=result.status==='pending_choice'?'Voyage en attente de résolution.':'Voyage terminé.';
      if(window.parent!==window)window.parent.postMessage({type:'roughby:travel-settled'},location.origin);
      const refreshed=await readTravelOptions();
      travelOptions=refreshed??{csrf:travelOptions?.csrf,treasury:result.treasury,destinations:[],pendingTravelId:result.status==='pending_choice'?result.travelId:null};
      currentDestination=repository.getDestination(refreshed?.currentDestinationId??result.currentDestinationId)??null;
      adjacentIds=new Set((travelOptions?.destinations??[]).map(d=>d.id));
      focusArrival(result);
    }catch(error){
      travelMessage=choiceCommand?'Résultat non confirmé. Réessayez le même choix.':error.message;
    }finally{travelBusy=false;draw();}
  }
  async function advanceImmersive(travel){
    if(travelBusy)throw Error('Voyage occupé');
    advanceCommand??={travelId:travel.travelId,version:travel.version,commandId:crypto.randomUUID()};
    travelBusy=true;
    try{
      const response=await fetch('/api/club/travel/advance',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...advanceCommand,csrf:travelOptions.csrf})});
      const result=await response.json();
      if(!response.ok){if(result.definitive===true)advanceCommand=null;throw Error(result.error||'Progression indisponible');}
      advanceCommand=null;travelResult=result;
      if(window.parent!==window)window.parent.postMessage({type:'roughby:travel-settled'},location.origin);
    }finally{travelBusy=false;draw();}
  }
  async function recoverImmersiveTravel(){
    if(travelBusy||presenceBusy||!travelResult?.narrative||travelResult.status==='completed'||document.hidden)return;
    presenceBusy=true;
    try{
      const current=travelResult;
      if(current.narrative.executionMode!=='automatic'){
        const response=await fetch('/api/club/travel/heartbeat',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({travelId:current.travelId,csrf:travelOptions.csrf})});
        if(response.ok)return;
      }
      const pending=await readPendingTravel();
      const next=pending.travel??(await readTravelSummary()).travel;
      if(!travelBusy&&travelResult===current&&next?.travelId===current.travelId){
        travelResult=next;advanceCommand=null;choiceCommand=null;
        if(pending.csrf)travelOptions.csrf=pending.csrf;
        draw();
      }
    }catch(error){travelMessage=error.message;}
    finally{presenceBusy=false;}
  }
  function showImmersiveTravel(){
    const preview=!travelResult&&confirmingDestinationId&&travelOptions?.presentation;
    if(!travelResult?.narrative&&!preview){if(presenceTimer!==null){clearInterval(presenceTimer);presenceTimer=null;}return false;}
    if(!travelResult||travelResult.status==='completed'){if(presenceTimer!==null){clearInterval(presenceTimer);presenceTimer=null;}}
    else if(presenceTimer===null){presenceTimer=setInterval(()=>void recoverImmersiveTravel(),10000);}
    if(!immersiveModal){
      const css=document.createElement('link');css.rel='stylesheet';css.href='/static/roughby-event-modal.css';document.head.append(css);
      immersiveModal=createTravelModal({onStart:async preview=>{await submitDeparture(preview.destinationId);if(!travelResult)throw Error(travelMessage||'Départ non confirmé');if(travelResult.narrative?.status==='OPENING')await advanceImmersive(travelResult);},onCancel:async()=>{if(departureCommand)throw Error('Départ non confirmé');confirmingDestinationId=null;if(document.body.dataset.worldPlayer==='true')returnToLocality();else draw();},onAdvance:advanceImmersive,onChoice:async(travel,code)=>{await submitTravelChoice(code);if(choiceCommand)throw Error('Choix non confirmé');},onAcknowledge:async travel=>{
        const response=await fetch('/api/club/travel/acknowledge',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({travelId:travel.travelId,csrf:travelOptions.csrf})});
        if(!response.ok)throw Error('Bilan non confirmé');
        await exploreArrival();
        if(travelResult)throw Error('Position non confirmée');
      }});
    }
    if(preview)return immersiveModal.prepare({...travelOptions,destinationId:confirmingDestinationId,destinationName:repository.getDestination(confirmingDestinationId)?.americanName??confirmingDestinationId,commandPending:!!departureCommand});
    return immersiveModal.present(travelResult);
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void recoverImmersiveTravel();});
  window.addEventListener('pagehide',()=>{if(presenceTimer!==null){clearInterval(presenceTimer);presenceTimer=null;}});
  window.addEventListener('pageshow',()=>{if(travelResult?.narrative&&travelResult.status!=='completed'){showImmersiveTravel();void recoverImmersiveTravel();}});
  function transition(result, restore = null, preserveGroup = false) {
    if(!departureCommand)confirmingDestinationId=null;
    interaction.cancel();
    if (!result.ok) { status(reasons[result.reason] ?? `Action indisponible : ${result.reason}`); return; }
    if (!preserveGroup) clearGroup(); if(!artwork)status(isLab?'Rendu géographique provisoire — équipes et défi simulés.':'Rendu géographique provisoire — consultation uniquement.'); draw(); if (!focusKey(restore)) title.focus();
  }
  function appendLocalityPanorama(destination) {
    const image = document.createElement('img');
    image.className = 'wm-locality-panorama';
    image.alt = '';
    const allowed = ['mountain','fortified','forest','port','plains','desert','fallback'];
    const configured = travelOptions?.panoramas?.[destination.id];
    const code = allowed.includes(configured) ? configured : 'fallback';
    const base = '/assets/ui/illustrations/localities/locality-';
    const fallback = base + 'fallback.webp';
    image.addEventListener('error', () => {
      if (image.getAttribute('src') !== fallback) image.src = fallback;
      else image.hidden = true;
    });
    image.src = base + code + '.webp';
    panel.append(image);
  }
  function renderLocalityPanel(destination) {
    panel.closest('#panel').dataset.locality = 'true';
    title.textContent = destination.americanName;
    $('panel-kind').textContent = 'Localité actuelle';
    appendLocalityPanorama(destination);
    const heading = document.createElement('h3');
    heading.className = 'wm-locality-heading';
    heading.textContent = 'Lieux à découvrir';
    panel.append(heading);
    const places = travelOptions?.currentDestinationId === destination.id ? travelOptions.places : null;
    if (!Array.isArray(places) || !places.length) {
      const empty = document.createElement('p');
      empty.className = 'wm-locality-empty';
      empty.textContent = Array.isArray(places) ? 'Aucun lieu visitable disponible pour le moment.' : 'Informations sur les lieux indisponibles.';
      panel.append(empty);
      return;
    }
    const list = document.createElement('ul');
    list.className = 'wm-locality-places';
    for (const place of places) {
      const row = document.createElement('li');
      row.dataset.placeId = place.id;
      const icon = document.createElement('img');
      icon.className = 'wm-place-icon';
      icon.alt = '';
      const allowed = ['stadium','tavern','shop','blacksmith','apothecary','inn','fallback'];
      const code = allowed.includes(place.iconCode) ? place.iconCode : ({stadium:'stadium',tavern:'tavern',shop:'shop',healer:'apothecary'})[place.type] ?? 'fallback';
      const base = '/assets/ui/icons/locations/';
      icon.addEventListener('error', () => {
        if (icon.getAttribute('src') !== base+'fallback.webp') icon.src = base+'fallback.webp';
        else icon.hidden = true;
      });
      icon.src = base+code+'.webp';
      const type = ({stadium:'Stade',tavern:'Taverne',shop:'Échoppe',healer:'Soigneur',customization:'Personnalisation',blacksmith:'Forge',apothecary:'Apothicaire',inn:'Auberge'})[place.type] ?? 'Établissement';
      const label = document.createElement('span');
      label.className = 'wm-place-copy';
      const name = document.createElement('strong');
      name.textContent = place.name || type;
      const subtitle = document.createElement('small');
      subtitle.textContent = type;
      label.append(name,subtitle);
      row.append(icon,label);
      if(!isLab&&!isFounding&&['shop','tavern'].includes(place.type)){
        const openPlace=()=>{const map=document.querySelector('.map-section');if(map.hidden){if(place.type==='tavern')shopView.close();else tavernView.close();}if(!map.hidden)(place.type==='tavern'?tavernView:shopView).open(place);};
        row.tabIndex=0;row.setAttribute('role','button');row.classList.add('wm-shop-entry');
        row.addEventListener('click',openPlace);
        row.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openPlace();}});
      }
      list.append(row);
    }
    panel.append(list);
  }
  let qualificationTarget = '';
  let qualificationNotice = '';
  let qualificationReachCache=null;
  function qualificationReach(origin) {
    if(!v3RouteGeometry)return new Set();
    if(qualificationReachCache?.origin===origin&&qualificationReachCache.graph===v3RouteGeometry)return qualificationReachCache.ids;
    const adjacency=new Map();
    for(const e of v3RouteGeometry.edges){
      if(!e.bidirectional||e.category.startsWith('LM-')||e.category==='TM')continue;
      for(const [a,b] of [[e.from,e.to],[e.to,e.from]]){if(!adjacency.has(a))adjacency.set(a,[]);adjacency.get(a).push(b);}
    }
    const seen=new Set([origin]),queue=[origin],ids=new Set();
    for(let i=0;i<queue.length;i++)for(const b of adjacency.get(queue[i])??[]){if(seen.has(b))continue;seen.add(b);if(/^BB-D\d+$/.test(b))ids.add(b);else queue.push(b);}
    qualificationReachCache={origin,graph:v3RouteGeometry,ids};return ids;
  }
  function qualificationPath(origin,destination) {
    if(!v3RouteGeometry) return null;
    const adjacency=new Map();
    for(const e of v3RouteGeometry.edges) {
      if(e.category.startsWith('LM-')||e.category==='TM') continue;
      for(const [a,b] of [[e.from,e.to],...(e.bidirectional?[[e.to,e.from]]:[])]) {
        if(!adjacency.has(a)) adjacency.set(a,[]);
        adjacency.get(a).push({to:b,e});
      }
    }
    const best=new Map([[origin,{distance:0,segments:[],categories:[]}]]), pending=new Set([origin]);
    while(pending.size) {
      const a=[...pending].sort((x,y)=>best.get(x).distance-best.get(y).distance||x.localeCompare(y))[0];
      pending.delete(a);
      if(a===destination) return best.get(a);
      if(a!==origin&&/^BB-D\d+$/.test(a)) continue;
      const prev=best.get(a);
      for(const {to,e} of adjacency.get(a)||[]) {
        const distance=prev.distance+e.lengthBB;
        if(best.has(to)&&best.get(to).distance<=distance) continue;
        best.set(to,{distance,segments:[...prev.segments,e.id],categories:[...prev.categories,e.category]}); pending.add(to);
      }
    }
    return null;
  }
  function validateQualification() {
    if(!qualificationConnections||!v3RouteGeometry) return {errors:['Réseau ou géométrie indisponible.'],pairs:0};
    const errors=[], ids=new Set(repository.getDestinations().map(d=>d.id)), edges=new Map(v3RouteGeometry.edges.map(e=>[e.id,e]));
    const links=new Set(), adjacency=new Map([...ids].map(id=>[id,new Set()]));
    for(const c of qualificationConnections) {
      const key=c.origin+'|'+c.destination;
      if(links.has(key)) errors.push('Doublon : '+key);
      links.add(key);
      if(!ids.has(c.origin)||!ids.has(c.destination)||c.origin===c.destination) {errors.push('Extrémités invalides : '+key);continue;}
      adjacency.get(c.origin).add(c.destination);
      let at=c.origin,distance=0,valid=Array.isArray(c.segments)&&c.segments.length>0;
      const categories=[];
      for(const id of c.segments??[]) {
        const e=edges.get(id);
        if(!e||!(e.from===at||(e.bidirectional&&e.to===at))) {valid=false;break;}
        at=e.from===at?e.to:e.from; distance+=e.lengthBB; categories.push(e.category);
        if(ids.has(at)&&at!==c.destination) valid=false;
      }
      if(!valid||at!==c.destination||!Number.isFinite(c.distance)||Math.abs(distance-c.distance)>1e-7||JSON.stringify(categories)!==JSON.stringify(c.categories)||c.maritime!==categories.some(x=>x.startsWith('LM-'))||c.portTransfer!==categories.includes('TM')) errors.push('Itinéraire invalide : '+key);
    }
    for(const c of qualificationConnections) if(!links.has(c.destination+'|'+c.origin)) errors.push('Connexion asymétrique : '+c.origin+'|'+c.destination);
    for(const [id,neighbors] of adjacency) if(!neighbors.size) errors.push('Localité isolée : '+id);
    const first=ids.values().next().value, seen=new Set(first?[first]:[]), queue=first?[first]:[];
    while(queue.length) for(const id of adjacency.get(queue.shift())??[]) if(!seen.has(id)){seen.add(id);queue.push(id);}
    if(seen.size!==ids.size) errors.push('Réseau non connexe : '+seen.size+'/'+ids.size+' localités.');
    return {errors,pairs:links.size/2};
  }
  function exportQualification() {
    const check=validateQualification();
    if(check.errors.length||!qualificationCandidate) return;
    const connections=[...qualificationConnections].sort((a,b)=>a.origin.localeCompare(b.origin)||a.destination.localeCompare(b.destination));
    const degrees=new Map(repository.getDestinations().map(d=>[d.id,0]));
    for(const c of connections) degrees.set(c.origin,degrees.get(c.origin)+1);
    const report={towns:degrees.size,directedConnections:connections.length,asymmetric:0,isolated:[],maxDegree:Math.max(...degrees.values()),incompatibleLegacy:qualificationCandidate.incompatibleLegacy.length,maritime:connections.filter(c=>c.maritime).length,portTransfer:connections.filter(c=>c.portTransfer).length};
    const output={...qualificationCandidate,report,connections};
    const blob=new Blob([JSON.stringify(output,null,2)+'\n'],{type:'application/json'});
    const url=URL.createObjectURL(blob), link=document.createElement('a');
    link.href=url;link.download='travel-candidate.json';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function fitQualification() {
    if(!qualificationOrigin||navigation.getState().view.kind!=='region')return;
    navigation.setPresentationBounds(playerBoundsFor(navigation.getState().view.regionId));
    const {camera}=navigation.getState();
    const points=[qualificationOrigin,...(qualificationConnections??[]).filter(c=>c.origin===qualificationOrigin).map(c=>c.destination)].map(id=>repository.getDestination(id)).filter(Boolean);
    const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    const scale=Math.min(camera.viewport.width*.76/Math.max(1,maxX-minX),camera.viewport.height*.76/Math.max(1,maxY-minY));
    const zoom=Math.max(1,Math.min(6,scale/(camera.scale/camera.zoom)));
    navigation.applyRegionCamera(new camera.constructor(camera.bounds,camera.viewport,camera.kind,{x:(minX+maxX)/2,y:(minY+maxY)/2},zoom));
  }
  function editQualification(remove) {
    const a=qualificationOrigin,b=qualificationTarget;
    if(!a||!b||a===b||!qualificationConnections) return;
    const pair=c=>(c.origin===a&&c.destination===b)||(c.origin===b&&c.destination===a);
    const existing=qualificationConnections.filter(pair);
    const previous=[...qualificationConnections];
    if(remove) {
      if(existing.some(c=>c.maritime||c.portTransfer)) {qualificationNotice='Liaison maritime protégée.';draw();return;}
      qualificationConnections=qualificationConnections.filter(c=>!pair(c));
      qualificationNotice='Connexion supprimée du brouillon.';
    } else {
      if(existing.length) return;
      const forward=qualificationPath(a,b), reverse=qualificationPath(b,a);
      if(!forward||!reverse) {qualificationNotice='Aucun itinéraire terrestre bidirectionnel sans localité intermédiaire.';draw();return;}
      qualificationConnections.push({origin:a,destination:b,...forward,sources:['manual-qualification'],maritime:false,portTransfer:false},{origin:b,destination:a,...reverse,sources:['manual-qualification'],maritime:false,portTransfer:false});
      qualificationNotice='Connexion ajoutée au brouillon.';
    }
    const check=validateQualification();
    if(check.errors.length){qualificationConnections=previous;qualificationNotice='Modification refusée : '+check.errors[0];}
    else {try {localStorage.setItem('bb-travel-qualification-v1',JSON.stringify({networkSha256:qualificationCandidate.networkSha256,connections:qualificationConnections}));qualificationNotice+=' Sauvegardé localement.';}catch{qualificationNotice+=' Sauvegarde locale indisponible : exporter le JSON.';}}
    fitQualification(); draw();
  }
  function draw() {
    const { view, mode } = navigation.getState();
    $('back').disabled = view.kind === 'world'; $('lab-controls').hidden = !isLab || isTravelQualification || mode !== 'lab';
    $('panel').dataset.view = view.kind;
    document.body.dataset.view = view.kind;
    document.body.dataset.mode = mode;
    $('world-progress').hidden = view.kind !== 'world';
    $('world-segments').hidden = !isLab || view.kind !== 'world';
    $('panel-kind').textContent = (isLab?'Simulation · ':isFounding?'Fondation · ':'Voyage · ') + { world: 'Carte du monde', region: 'Région', destination: 'Destination', challenge: 'Défi simulé' }[view.kind];
    delete panel.closest('#panel').dataset.locality;
    panel.replaceChildren(); drawMap();
    if (isTravelQualification) {
      $('panel-kind').textContent = 'Qualification des voyages';
      title.textContent = 'Localité de référence';
      $('world-progress').hidden = true;
      $('world-segments').hidden = true;
      const label = document.createElement('label');
      label.textContent = 'Choisir une localité';
      const select = document.createElement('select');
      select.setAttribute('aria-label','Localité de référence');
      const placeholder = new Option('Sélectionner…','');
      select.append(placeholder);
      for (const d of [...repository.getDestinations()].sort((a,b)=>a.americanName.localeCompare(b.americanName,'fr'))) select.append(new Option(d.americanName,d.id));
      select.value = qualificationOrigin ?? '';
      select.addEventListener('change',()=>{
        qualificationOrigin = select.value || null;
        if (qualificationOrigin) {
          const d = repository.getDestinations().find(x=>x.id===qualificationOrigin);
          while(navigation.getState().view.kind!=='world') { if(!navigation.back().ok) break; }
          if(d) navigation.selectRegion(d.regionId);
          fitQualification();
        }
        draw();
      });
      label.append(select); panel.append(label);
      if (qualificationOrigin) context('Localité sélectionnée',[repository.getDestinations().find(d=>d.id===qualificationOrigin)?.americanName ?? qualificationOrigin]);
      else context('Qualification',['Choisis une localité dans la liste ou sur la carte.']);
      if(qualificationError) context('Erreur',[qualificationError]);
      else if(qualificationOrigin && qualificationConnections) {
        const routes=qualificationConnections.filter(c=>c.origin===qualificationOrigin);
        context('Connexions directes ('+routes.length+')',routes.map(c=>repository.getDestination(c.destination)?.americanName??c.destination).sort((a,b)=>a.localeCompare(b,'fr')));
        const target=document.createElement('select');
        target.setAttribute('aria-label','Localité à relier');
        target.append(new Option('Choisir une destination…',''));
        context('Légende',['Blanc : référence · Or : reliée','Vert : ajout possible · Gris : non raccordable']);
        const reachable=qualificationReach(qualificationOrigin);
        const linked=new Set(routes.map(c=>c.destination));
        for(const [label,predicate] of [['Connexions existantes',id=>linked.has(id)],['Ajouts possibles',id=>!linked.has(id)&&reachable.has(id)],['Non raccordables directement',id=>!linked.has(id)&&!reachable.has(id)]]){
          const group=document.createElement('optgroup');group.label=label;
          for(const d of [...repository.getDestinations()].filter(d=>d.id!==qualificationOrigin&&predicate(d.id)).sort((a,b)=>a.americanName.localeCompare(b.americanName,'fr'))){const option=new Option(d.americanName,d.id);option.disabled=!linked.has(d.id)&&!reachable.has(d.id);group.append(option);}
          if(group.children.length)target.append(group);
        }
        if(qualificationTarget===qualificationOrigin) qualificationTarget='';
        target.value=qualificationTarget;
        target.addEventListener('change',()=>{qualificationTarget=target.value;qualificationNotice='';draw();});
        panel.append(target);
        const existing=routes.find(c=>c.destination===qualificationTarget);
        const action=document.createElement('button');
        action.type='button'; action.textContent=existing?'Supprimer la connexion':'Ajouter la connexion';
        action.disabled=!qualificationTarget||(!existing&&!reachable.has(qualificationTarget))||!!(existing?.maritime||existing?.portTransfer);
        action.addEventListener('click',()=>editQualification(!!existing)); panel.append(action);
        if(qualificationNotice) context('Brouillon',[qualificationNotice]);
        const check=validateQualification();
        context('Intégrité du brouillon',check.errors.length?[check.errors.length+' anomalie(s) — export interdit.',...check.errors.slice(0,8)]:[check.pairs+' connexions bidirectionnelles — réseau valide.']);
        const exportButton=document.createElement('button');
        exportButton.type='button';exportButton.textContent='Exporter le réseau JSON';
        exportButton.disabled=check.errors.length>0||!qualificationCandidate;
        exportButton.addEventListener('click',exportQualification);panel.append(exportButton);
        context('Sauvegarde',['Brouillon enregistré localement après chaque modification valide. Export JSON pour publication.']);
      }
      return;
    }
    if(!isLab&&!isFounding&&showImmersiveTravel())return;
    if(!isLab&&!isFounding&&travelMessage)context('Voyage',[travelMessage]);
    if(!isLab&&!isFounding&&departureCommand&&!travelBusy){
      button('Réessayer le départ','travel-confirm:'+departureCommand.destinationId,true);
    }
    if(!isLab&&!isFounding&&travelResult&&confirmingDestinationId===null){
      const roster=travelResult.roster??[];
      const cascade=travelResult.cascade??[];
      const faces=cascade.filter(step=>Number.isInteger(step.face)).map(step=>'Face '+step.face);
      const changes=cascade.flatMap(step=>step.effects??[]).filter(effect=>effect.key==='treasury'&&Number.isFinite(effect.before)&&Number.isFinite(effect.after));
      const delta=changes.reduce((sum,e)=>sum+e.after-e.before,0);
      const signed=value=>(value>0?'+':'')+value.toLocaleString('fr-FR')+' PO';
      const cost=travelResult.treasuryCost;
      context('Bilan du voyage',[
        ...(faces.length?['Tirage : '+faces.join(' → ')]:[]),
        ...(travelResult.status==='pending_choice'?['Rencontre : '+(travelResult.eventName??'choix en attente')]:[]),
        ...(changes.length?changes.map(e=>'Événement : '+signed(e.after-e.before)):['Aucune conséquence financière de la résolution à ce stade.']),
        ...(Number.isFinite(cost)?['Coût du départ : '+cost.toLocaleString('fr-FR')+' PO',
          (travelResult.status==='completed'?'Coût total : ':'Coût à ce stade : ')+signed(cost-delta).replace(/^\+/,'')]:[])
      ]);
      context('Ressources du club',['Trésorerie : '+(travelOptions?.treasury??travelResult.treasury),
        ...(roster.length?['Fatigue des '+roster.length+' joueurs : '+Math.min(...roster.map(p=>p.fatigue))+' à '+Math.max(...roster.map(p=>p.fatigue))+' / 100']:[])]);
    }
    if(!isLab&&!isFounding&&travelResult?.status==='pending_choice'){
      title.textContent=travelResult.eventName??'Événement de voyage';
      context('Voyage en cours',[repository.getDestination(travelResult.destinationId)?.americanName??travelResult.destinationId]);
      for(const choice of travelResult.choices??[]){
        context(choice.name??choice.name_key??choice.code,[choice.description??choice.description_key??'',...(!choice.available?[({condition:'Condition non remplie',cascade_unavailable:'Résolution suivante indisponible'})[choice.reason]??choice.reason??'Choix indisponible']:[])]);
        button('Choisir','travel-choice:'+choice.code,true,travelBusy||!choice.available||!!choiceCommand&&choiceCommand.choiceCode!==choice.code);
      }
      return;
    }
    if(!isLab&&!isFounding&&travelResult?.status==='completed'){
      title.textContent=currentDestination?.americanName??'Destination';
      button('Explorer la localité','travel-explore',true,travelBusy);
      return;
    }
    if (view.kind === 'world') {
      title.textContent = 'Les régions';
      const regions = navigation.getRegions();
      const accessible = regions.filter(r => r.access === 'accessible').length;
      $('world-progress').textContent = isLab ? `${accessible} / ${regions.length} régions accessibles (simulation)` : currentDestination ? 'Position actuelle : ' + currentDestination.americanName : 'État du club indisponible — consultation uniquement.';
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
      if (document.body.dataset.worldPlayer === 'true' && currentDestination && !groupMembers) {
        title.textContent = currentDestination.americanName;
        renderLocalityPanel(currentDestination);
        return;
      }
      if (currentDestination) {
        context('Position actuelle', [currentDestination.americanName]);
        context('Destinations directement reliées', [...adjacentIds].map(id => repository.getDestination(id)?.americanName).filter(Boolean));
      }
      if (groupMembers) button('Toutes les destinations', 'group:all');
      if (!list.length) context('Destinations', [isLab?'Aucune destination pilote dans cette région.':'Aucune destination répertoriée dans cette région.']);
      for (const d of list) {
        if (groupMembers && !groupMembers.includes(d.destinationId)) continue;
        const destination = repository.getDestination(d.destinationId);
        button(isLab ? `${destination.americanName} — ${d.access === 'locked' ? 'verrouillée' : 'accessible'}` : destination.americanName, `destination:${d.destinationId}`, d.access !== 'locked');
      }
    } else {
      const destination = repository.getDestination(view.destinationId), d = navigation.getDestination();
      title.textContent = destination.americanName;
      if (isFounding){
        context('Implantation',['Sélectionnez un village admissible. Aucun déplacement.']);
        button(destination.category==='P'?'Choisir ce village':'Destination non admissible','founding:'+view.destinationId,destination.category==='P');
      }else if (!isLab) {
        if (document.body.dataset.worldPlayer === 'true' && view.destinationId === currentDestination?.id) {
          renderLocalityPanel(currentDestination);
          return;
        }
        const option=destinationOption(view.destinationId);
        const reason=({pending_choice:'Un voyage est déjà en cours.',invalid_configuration:'Configuration de voyage indisponible.',insufficient_treasury:'Trésorerie insuffisante.',resolution_unavailable:option?.reasonDetail||'Une issue du voyage ne peut pas être résolue.'})[option?.reason];
        const playerPanel = document.body.dataset.worldPlayer === 'true';
        if (playerPanel) {
          $('panel-kind').textContent = travelAvailable(view.destinationId) ? 'Destination accessible' : 'Destination';
          appendLocalityPanorama(destination);
          const route = document.createElement('div');
          route.className = 'wm-player-itinerary';
          route.textContent = currentDestination ? currentDestination.americanName + ' → ' + destination.americanName : 'Position du club indisponible.';
          panel.append(route);
          if(reason || !travelAvailable(view.destinationId)) context('Disponibilité',[reason || travelLabel(view.destinationId)]);
        } else {
          context('Club',[currentDestination?'Position actuelle : '+currentDestination.americanName:'État du club indisponible.',...(currentDestination?[travelLabel(view.destinationId)]:[]),...(reason?[reason]:[])]);
        }
        if(view.destinationId!==currentDestination?.id){
          if(option) {
            const conditions = [];
            if(Number.isFinite(travelOptions.treasuryCost)) conditions.push('Coût : '+travelOptions.treasuryCost+' PO');
            if(Number.isFinite(travelOptions.fatigueCost)) conditions.push('Fatigue : +'+travelOptions.fatigueCost+' / joueur (max. 100)');
            if(conditions.length && document.body.dataset.worldPlayer === 'true') {
              const section = document.createElement('section');
              section.className = 'wm-travel-conditions';
              const heading = document.createElement('h3');
              heading.textContent = 'Conditions du voyage';
              section.append(heading);
              for(const [code,value] of [['coins',Number.isFinite(travelOptions.treasuryCost)?'Coût : '+new Intl.NumberFormat('fr-FR').format(travelOptions.treasuryCost)+' PO':null],['fatigue',Number.isFinite(travelOptions.fatigueCost)?'Fatigue : +'+travelOptions.fatigueCost:null]]) {
                if(value===null)continue;
                const line=document.createElement('div'),label=document.createElement('span');
                const icon=new DOMParser().parseFromString(code==='coins'?"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"64\" height=\"64\" viewBox=\"0 0 64 64\"><g stroke=\"#70421d\" stroke-width=\"2.5\"><path d=\"M28 13v24c0 10 29 10 29 0V13\" fill=\"#d99a29\"/><ellipse cx=\"42.5\" cy=\"13\" rx=\"14.5\" ry=\"6\" fill=\"#ffe09a\"/><path d=\"M28 21c0 8 29 8 29 0M28 29c0 8 29 8 29 0\" fill=\"none\"/><path d=\"M6 34v17c0 10 32 10 32 0V34\" fill=\"#e6ac3b\"/><ellipse cx=\"22\" cy=\"34\" rx=\"16\" ry=\"7\" fill=\"#ffe5a0\"/><path d=\"M6 42c0 9 32 9 32 0\" fill=\"none\"/></g></svg>":"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\" stroke=\"#523820\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><g fill=\"#936137\"><path d=\"M6 17c-4-2-3-8 0-12s8-3 9 1-2 9-5 11zM5 20l5 1-1 5-5-1z\"/><path d=\"M19 21c-3-3-1-9 2-12s8-1 8 3-3 9-6 10zM18 24l5 1-2 5-5-2z\"/></g></svg>",'image/svg+xml').documentElement;
                icon.setAttribute('aria-hidden','true');icon.setAttribute('class','wm-metric-icon');
                const [name,...parts]=value.split(': ');
                label.textContent=name;
                const amount=document.createElement('strong');amount.textContent=parts.join(': ');
                line.append(icon,label,amount);
                if(code==='fatigue'){const note=document.createElement('small');note.textContent='par joueur (max. 100)';line.append(note);}
                section.append(line);
              }
              panel.append(section);
            } else if(conditions.length) context('Conditions du voyage',conditions);
          }
          if(confirmingDestinationId===view.destinationId&&travelAvailable(view.destinationId)){
            context('Confirmer le voyage',[
              'Après le départ : '+(travelOptions.treasury-travelOptions.treasuryCost)+' PO (hors événement).',
              'Arrivée après résolution de l’événement.'
            ]);
            button('Confirmer le départ','travel-confirm:'+view.destinationId,true,travelBusy);
            button('Annuler','travel-cancel',false,travelBusy||!!departureCommand);
            const actions=document.createElement('div');actions.style.display='grid';actions.style.gridTemplateColumns='minmax(0, 1fr) minmax(0, 1fr)';actions.style.gap='8px';const cancel=panel.lastElementChild,confirm=cancel.previousElementSibling;actions.append(confirm,cancel);panel.append(actions);
          }else button(playerPanel?'Voyager vers '+destination.americanName+' »':'Voyager','travel:'+view.destinationId,true,!travelAvailable(view.destinationId)||!!departureCommand);
        }
        if(confirmingDestinationId===null)button(playerPanel?'Annuler la sélection':'Retour aux localités','travel-back',false,travelBusy||!!departureCommand);
      }
      else if (view.kind === 'challenge') context('Défi accepté', ['Défi simulé accepté. Aucun match réel ni progression.', d.teams.find(t => t.id === view.challenge.opponentId).name]);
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
    if(!isLab&&!isFounding&&key==='travel-explore')void exploreArrival();
    else if(!isLab&&!isFounding&&key==='travel-back'){
      if(travelBusy||departureCommand||travelResult?.status==='pending_choice')return;
      const view=navigation.getState().view;
      confirmingDestinationId=null;
      transition(navigation.back(),backFocusKey(view),true);
    }
    else if(!isLab&&!isFounding&&key.startsWith('travel:')){
      const id=key.slice(7);
      if(!travelAvailable(id)||departureCommand)return;
      confirmingDestinationId=id;draw();focusKey('travel-cancel');
    }
    else if(!isLab&&!isFounding&&key.startsWith('travel-choice:'))submitTravelChoice(key.slice(14));
    else if(!isLab&&!isFounding&&key.startsWith('travel-confirm:'))submitDeparture(key.slice(15));
    else if(!isLab&&!isFounding&&key==='travel-cancel'){
      if(document.body.dataset.worldPlayer==='true'){returnToLocality();return;}
      const id=confirmingDestinationId;confirmingDestinationId=null;draw();focusKey('travel:'+id);
    }
    else if(key==='group:all')closeGroup();
    else if(key.startsWith('region:'))transition(navigation.selectRegion(key.slice(7)));
    else if(key.startsWith('destination:'))transition(navigation.selectDestination(key.slice(12)),null,true);
    else if(isFounding&&key.startsWith('founding:'))window.parent.postMessage({type:'roughby:founding-destination',id:key.slice(9)},location.origin);
    else if(isLab&&key.startsWith('team:'))transition(navigation.selectOpponent(key.slice(5)),null,true);
  });
  function targetOf(node) {
    const marker = node?.closest('[data-item]');
    if (marker && markers.contains(marker)) return `item:${marker.dataset.item}`;
    const region = node?.closest('[data-region]');
    if (region && geometry.contains(region)) return `region:${region.dataset.region}`;
    return null;
  }
  function returnToLocality() {
    if (travelBusy || departureCommand || travelResult) return;
    confirmingDestinationId = null;
    clearGroup();
    if (navigation.getState().view.kind === 'destination') {
      transition(navigation.back());
    } else {
      draw();
    }
  }
  function selectTarget(target) {
    if (target.startsWith('region:')) { transition(navigation.selectRegion(target.slice(7))); return; }
    const item = items.find(i => i.id === target.slice(5));
    if (!item) return;
    if (isTravelQualification && item.count === 1) { qualificationOrigin = item.memberIds[0]; fitQualification(); draw(); return; }
    if (document.body.dataset.worldPlayer === 'true' && item.count === 1 && currentDestination) {
      const id = item.memberIds[0];
      if (travelBusy || departureCommand || travelResult) return;
      if (id !== currentDestination.id && !travelAvailable(id)) {
        status('Destination indisponible : déplacement impossible.');
        return;
      }
      status('');
      if (id === currentDestination.id) {
        returnToLocality();
        return;
      }
    }
    if (document.body.dataset.worldPlayer === 'true' && navigation.getState().view.kind === 'destination') {
      if (travelBusy || departureCommand || travelResult) return;
      if (!navigation.back().ok) return;
    }
    if (item.count === 1) { transition(navigation.selectDestination(item.memberIds[0], document.body.dataset.worldPlayer === 'true' && travelAvailable(item.memberIds[0])), null, true); return; }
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
  window.addEventListener('pagehide',()=>{releaseV3Symbols();v3?.disable();artwork?.cancel();artwork?.clear()});
  if (isLab) {
    $('mode').addEventListener('change', () => { interaction.cancel(); navigation.setMode($('mode').value); draw(); });
    $('scenario').addEventListener('change', () => transition(navigation.setScenario(demoScenario(repository, $('scenario').value))));
    $('reset').addEventListener('click', () => transition(navigation.reset()));
  }
  $('controls').addEventListener('click', event => {
    const action = event.target.closest('[data-camera]')?.dataset.camera;
    if (!action) return;
    interaction.cancel();
    const { width, height } = navigation.getState().camera.viewport;
    if (action === 'in' || action === 'out') navigation.zoomAt({ x: width / 2, y: height / 2 }, action === 'in' ? 1.25 : 0.8);
    else if (action === 'overview') {
      let view = navigation.getState().view;
      for (let i=0; i<3 && view.kind !== 'world'; i++) {
        const result = navigation.back();
        if (!result.ok) break;
        view = navigation.getState().view;
      }
      navigation.recenter(); draw(); return;
    }
    else if (action === 'fit' && document.body.dataset.worldPlayer === 'true' && currentDestination) {
      while(navigation.getState().view.kind!=='world') { if(!navigation.back().ok)break; }
      if (navigation.selectRegion(currentDestination.regionId).ok) {
        confirmingDestinationId=null;clearGroup();status('');
        fitTravelDestinations();
        draw(); return;
      }
    }
    else if (action === 'fit') navigation.recenter();
    else navigation.pan({ x: action === 'left' ? -80 : action === 'right' ? 80 : 0, y: action === 'up' ? -80 : action === 'down' ? 80 : 0 });
    drawMap();
  });
  let dprQuery;
  function watchDpr(){
    dprQuery?.removeEventListener('change',watchDpr);
    dprQuery=matchMedia('(resolution: '+window.devicePixelRatio+'dppx)');
    dprQuery.addEventListener('change',watchDpr,{once:true});
    if(v3?.enabled)drawMap();
  }
  watchDpr();
  new ResizeObserver(() => {
    const next = viewport(), current = navigation.getState().camera.viewport;
    if (next.width === current.width && next.height === current.height) return;
    interaction.cancel(); navigation.resize(next); drawMap();
  }).observe(map);
  status(artwork?'Chargement des ressources RUN…':isLab?'Rendu géographique provisoire — équipes et défi simulés.':'Rendu géographique provisoire — consultation uniquement.'); draw(); void startStandardMap();
}
start().catch(error => {
  map.removeAttribute('data-initial-loading');
  status(`${isLab?'World Lab':'Atlas du Monde'} indisponible : ${error.message}. Générer le corpus avec pnpm run build:world.`);
  document.body.dataset.artRecovery = 'true';
  const retry = $('retry-art');
  retry.textContent = isLab?'Relancer le Lab':'Relancer la carte';
  // A bootstrap failure may have happened before the artwork retry listener was bound.
  retry.addEventListener('click', event => { event.stopImmediatePropagation(); location.reload(); }, {capture:true, once:true});
});
