// APP07: exact World dependencies; no general static directory or Lab exposure.
import { readFile, realpath } from 'node:fs/promises';
import { join, resolve, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { MANIFEST_SHA, validateManifest } from '../../src/world/presentation/v3-tile-loader.mjs';
import { validateBootstrap } from '../../src/world/presentation/asset-loader.mjs';

const ui=['index.html','app.mjs','travel-modal.mjs','wm-da05-header.mjs','shop.mjs','tavern.mjs',
  ...['style','wm-da04-runtime','wm-da04-panels','wm-da04-theme','wm-da05-world','wm-da05-assembly','wm-da05-finish','wm-da05-polish','shell-embed','shop','tavern'].map(s=>'styles/'+s+'.css')];
const runtime=[
  ...['camera','density','navigation','repository','simulation'].map(s=>s+'.js'),
  ...['asset-loader','interaction','labels','renderer','road-layer','v3-artwork','v3-tile-loader','wm-da05-assets'].map(s=>'presentation/'+s+'.mjs')
];
const roads=['R04-maritime','R11-maritime','R12-maritime','R11','R12'];
for(let i=1;i<=10;i++){
  const a='R'+String(i).padStart(2,'0'); roads.push(a);
  for(let j=i+1;j<=10;j++) roads.push(a+'-R'+String(j).padStart(2,'0'));
}
const ornaments=[
  ...['BTN01-bouton-action-principal','BTN02-bouton-action-secondaire','BTN03-bouton-cartographique'].flatMap(s=>[s,...['survole','presse','selectionne','desactive','focus-overlay'].map(x=>s+'-'+x)]),
  ...['aide','bas','droite','gauche','haut','recentrer','zoom-moins','zoom-plus'].map(s=>'ICO01-'+s),
  'ICO02-accessible','ICO02-verrouille','FRM01-cadre-carte','LST01-ligne-registre','SEP01-separateur-ornemental',
  'PAN01-panneau-destination','PAN02-panneau-contextuel','PAN03-bandeau-titre','PAN04-plaquette-identification','HDR01-RB-atlas-du-monde'
];
const exact=new Set([
  ...['coins','fatigue','duration','map-overview'].map(s=>'/assets/ui/icons/'+s+'.svg'),
  ...['stadium','tavern','shop','blacksmith','apothecary','inn','fallback'].map(s=>'/assets/ui/icons/locations/'+s+'.webp'),
  ...['mountain','fortified','forest','port','plains','desert','fallback'].map(s=>'/assets/ui/illustrations/localities/locality-'+s+'.webp'),
  ...ui.map(s=>'/app/world/'+s),...runtime.map(s=>'/dist/world/'+s),
  ...roads.map(s=>'/data/world/networks/legacy/'+s+'.mjs'),'/data/world/geography/pilot.mjs',
  ...ornaments.map(s=>'/assets/world/ornaments/'+s+'.png'),
  '/assets/world/textures/parchemin-eprouve.png','/assets/world/textures/MAT06-tissu-eprouve.png',
]);
const prefix='/app/world/assets/';
const legacyManifest='assets/world/cartography/manifests/legacy.json';
const v3Root='assets/world/cartography/runtime/v3/qualified-c05/';
const v3Manifest=v3Root+'v3-experimental.json';
const v3RouteGeometry='data/world/networks/candidates/T2/T2-vue-active.json';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
export const worldFramePolicy="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'; form-action 'none'";
export function isWorldResource(path){
  return exact.has(path)||/^\/assets\/(?:items|places)\/[a-z0-9_-]+\.webp$/.test(path)||path===prefix+'manifest.json'||path===prefix+'v3/v3-experimental.json'||path===prefix+'v3/route-geometry.json'||
    /^\/app\/world\/assets\/v3\/tiles\/(?:terrain|maritime|terrestrial)\/Z(?:-1|0|1|2)\/\d+-\d+\.png$/.test(path)||
    /^\/app\/world\/assets\/(?:maps|markers)\/world-lab-run-v1\/[a-zA-Z0-9_/-]+\.webp$/.test(path);
}
export function createWorldResources(root){
  async function safeRead(relative){
    const base=await realpath(resolve(root)), file=join(base,relative);
    if(await realpath(file)!==file) throw Error('Chemin World refusé');
    return readFile(file);
  }
  async function legacy(){
    const bytes=await safeRead(legacyManifest);
    return {bytes,manifest:validateBootstrap(JSON.parse(bytes))};
  }
  async function v3(){
    const bytes=await safeRead(v3Manifest);
    if(sha(bytes)!==MANIFEST_SHA)throw Error('Intégrité manifeste V3');
    return {bytes,manifest:validateManifest(JSON.parse(bytes))};
  }
  function verify(bytes,entry){
    if(bytes.length!==entry.bytes||sha(bytes)!==entry.sha256)throw Error('Intégrité ressource World');
    return bytes;
  }
  async function asset(path){
    if(!isWorldResource(path))throw Error('Ressource World refusée');
    if(path===prefix+'manifest.json') return (await legacy()).bytes;
    if(path===prefix+'v3/v3-experimental.json') return (await v3()).bytes;
    if(path===prefix+'v3/route-geometry.json'){
      const {manifest}=await v3();
      const bytes=await safeRead(v3RouteGeometry);
      if(sha(bytes)!==manifest.networkRef.sha256)throw Error('Intégrité géométrie V3');
      return bytes;
    }
    if(path.startsWith(prefix+'v3/tiles/')){
      const name=path.slice((prefix+'v3/tiles/').length);
      const {manifest}=await v3();
      const entry=manifest.zoomLevels.flatMap(z=>Object.values(z.layers).flatMap(l=>l.tiles)).find(t=>t.path===name);
      if(!entry)throw Error('Tuile non répertoriée');
      return verify(await safeRead(v3Root+'tiles/'+entry.path),entry);
    }
    if(path.startsWith(prefix)){
      const name=path.slice(prefix.length),{manifest}=await legacy();
      const entry=Object.values(manifest.assets).find(a=>a.path===name);
      if(!entry)throw Error('Ressource Legacy non répertoriée');
      const base=entry.kind==='marker'?'assets/world/cartography/runtime/shared/':'assets/world/cartography/runtime/legacy/';
      return verify(await safeRead(base+entry.path),entry);
    }
    return safeRead(path.slice(1));
  }
  return async function serve(req,res,route,send,{founding=false}={}){
    const path=route.path;
    if(path==='/app/world/index.html'){
      // Never allow the query-activated standalone Lab mode on the game server.
      if(req.url!==path+(founding?'?founding=1':''))return send(req,res,404,'Introuvable');
      try{
        await Promise.all(runtime.map(s=>safeRead('dist/world/'+s)));
        const html=(await asset(path)).toString('utf8');
        // One maintained document; only the embedded instance gets an extra style.
        const embedded=html.replace('<title>BB — Atlas du Monde</title>','<title>Roughby — Atlas du Monde</title>')
          .replace('</head>','  <link rel="stylesheet" href="./styles/shell-embed.css">\n</head>');
        return send(req,res,200,embedded,mime['.html'],{'Content-Security-Policy':worldFramePolicy});
      }catch{
        return send(req,res,503,'Atlas du Monde indisponible. Exécutez pnpm run build:world puis rechargez le module.',undefined,{'Content-Security-Policy':worldFramePolicy});
      }
    }
    try{return send(req,res,200,await asset(path),mime[extname(path)]);}
    catch{return send(req,res,404,'Introuvable');}
  };
}
