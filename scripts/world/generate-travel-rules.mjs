// Generate a reviewable classification, not a runtime travel network.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const source = new URL('../../data/world/networks/candidates/T2/T2-vue-active.json', import.meta.url);
const output = new URL('../../data/world/networks/candidates/T2/travel-rules.json', import.meta.url);
const raw = readFileSync(source);
const graph = JSON.parse(raw);
const town = id => /^BB-D\d+$/.test(id);
const maritime = e => e.category.startsWith('LM-') || e.category === 'TM';
const incident = new Map(Object.keys(graph.nodes).map(id => [id, []]));
for (const e of graph.edges) {
  if (!incident.has(e.from) || !incident.has(e.to)) throw Error('Invalid edge '+e.id);
  incident.get(e.from).push({neighbor:e.to,edge:e});
  incident.get(e.to).push({neighbor:e.from,edge:e});
}
const nodes = Object.fromEntries([...incident].sort(([a],[b])=>a.localeCompare(b)).map(([id,es])=>{
  const accesses = es.filter(x=>town(x.neighbor));
  const others = es.filter(x=>!town(x.neighbor));
  const classification = town(id) ? 'locality' : es.some(x=>maritime(x.edge)) ? 'maritime' : !accesses.length ? 'ordinary' : others.length<=1 ? 'terminal_access' : 'ambiguous_access';
  return [id,{classification, accesses:town(id)?[]:accesses.map(x=>({localityId:x.neighbor,segmentId:x.edge.id,rule:'unqualified'})).sort((a,b)=>a.segmentId.localeCompare(b.segmentId))}];
}));
const report = {};
for (const n of Object.values(nodes)) report[n.classification]=(report[n.classification]||0)+1;
const rules = {schema:'bb-travel-rules-v1',status:'draft_not_for_runtime',networkSha256:createHash('sha256').update(raw).digest('hex'),report,nodes};
console.log(JSON.stringify(report,null,2));
if (process.argv.includes('--write')) {
  if (existsSync(output)) throw Error('Refusing to overwrite existing travel rules');
  writeFileSync(output,JSON.stringify(rules,null,2)+'\n',{flag:'wx'});
}
