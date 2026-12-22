// Experimental candidate only. Never imported by the travel engine.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { directlyConnectedDestinations } from '../../src/world/presentation/road-layer.mjs';
const read = path => readFileSync(new URL('../../'+path, import.meta.url));
const raw = read('data/world/networks/candidates/T2/T2-vue-active.json');
const graph = JSON.parse(raw);
const p2 = JSON.parse(read('data/world/networks/references/P2/P2-reference.json'));
const town = id => /^BB-D\d+$/.test(id);
const towns = Object.keys(graph.nodes).filter(town).sort();
const adj = new Map(), groups = new Map();
const access = e => ['metro_access','secondary_branch','local_path'].includes(e.kind);
for (const e of graph.edges) {
  if (!graph.nodes[e.from] || !graph.nodes[e.to] || !Number.isFinite(e.lengthBB) || e.lengthBB < 0) throw Error('Invalid edge '+e.id);
  const parent = p2.parent_of[e.id] || e.id;
  if (!groups.has(parent)) groups.set(parent, []);
  groups.get(parent).push(e);
  for (const [a,b] of [[e.from,e.to], ...(e.bidirectional ? [[e.to,e.from]] : [])]) {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a).push({to:b,e});
  }
}
function paths(origin, allowed = () => true) {
  const best = new Map([[origin, {distance:0,segments:[],categories:[]}]]);
  const pending = new Set([origin]);
  while (pending.size) {
    const a = [...pending].sort((x,y)=>best.get(x).distance-best.get(y).distance || x.localeCompare(y))[0];
    pending.delete(a);
    if (a !== origin && town(a)) continue;
    const prev = best.get(a);
    for (const {to,e} of adj.get(a)||[]) {
      if (!allowed(a,to,e)) continue;
      const distance = prev.distance+e.lengthBB;
      if (best.has(to) && best.get(to).distance <= distance) continue;
      best.set(to,{distance,segments:[...prev.segments,e.id],categories:[...prev.categories,e.category]});
      pending.add(to);
    }
  }
  return best;
}
const links = new Map(), incompatible = [];
function add(origin,destination,path,source) {
  const key = origin+'|'+destination;
  const old = links.get(key);
  const sources = [...new Set([...(old?.sources||[]),source])].sort();
  if (old && old.distance <= path.distance) {old.sources=sources;return;}
  links.set(key,{origin,destination,...path,sources,maritime:path.categories.some(c=>c.startsWith('LM-')),portTransfer:path.categories.includes('TM')});
}
for (const origin of towns) {
  const found = paths(origin);
  for (const destination of directlyConnectedDestinations(origin)) {
    if (found.has(destination)) add(origin,destination,found.get(destination),'legacy-compatible');
    else incompatible.push({origin,destination});
  }
}
for (const [parent,edges] of groups) {
  const nodes = new Set(edges.flatMap(e=>[e.from,e.to]));
  const served = new Set([...nodes].filter(town));
  for (const n of nodes) for (const {to,e} of adj.get(n)||[]) if (!town(n)&&town(to)&&access(e)) served.add(to);
  const allowed = new Set(edges.map(e=>e.id));
  for (const origin of served) {
    const found = paths(origin,(a,b,e)=>allowed.has(e.id)||((a===origin||served.has(b))&&access(e)));
    for (const destination of served) if (origin!==destination&&found.has(destination)) add(origin,destination,found.get(destination),'axis:'+parent);
  }
}
// A regional boundary is a technical split, not a mandatory stop.
for (const [node,incident] of adj) {
  if (town(node)||!node.endsWith(':boundary')||incident.length!==2) continue;
  const [a,b]=incident;
  if (!town(a.to)||!town(b.to)||a.to===b.to) continue;
  if (![a.e,b.e].every(e=>e.bidirectional&&e.kind==='native_corridor_reuse'&&!e.category.startsWith('LM-')&&e.category!=='TM')||a.e.category!==b.e.category) continue;
  for (const [from,to] of [[a,b],[b,a]]) {
    if (links.has(from.to+'|'+to.to)) continue;
    add(from.to,to.to,{distance:from.e.lengthBB+to.e.lengthBB,segments:[from.e.id,to.e.id],categories:[from.e.category,to.e.category]},'regional-boundary-continuity');
  }
}
const connections = [...links.values()].sort((a,b)=>a.origin.localeCompare(b.origin)||a.destination.localeCompare(b.destination));
const degrees = towns.map(id=>connections.filter(c=>c.origin===id).length);
const report = {towns:towns.length,directedConnections:connections.length,asymmetric:connections.filter(c=>!links.has(c.destination+'|'+c.origin)).length,isolated:towns.filter((_,i)=>!degrees[i]),maxDegree:Math.max(...degrees),incompatibleLegacy:incompatible.length,maritime:connections.filter(c=>c.maritime).length,portTransfer:connections.filter(c=>c.portTransfer).length};
const candidate = {schema:'bb-travel-candidate-v1',status:'experimental_not_for_runtime',networkSha256:createHash('sha256').update(raw).digest('hex'),report,incompatibleLegacy:incompatible,connections};
console.log(JSON.stringify({...report,twinFalls:connections.filter(c=>c.origin==='BB-D0160').map(c=>c.destination)},null,2));
if (process.argv.includes('--write')) writeFileSync(new URL('../../data/world/networks/candidates/T2/travel-candidate.json',import.meta.url),JSON.stringify(candidate,null,2)+'\n');
