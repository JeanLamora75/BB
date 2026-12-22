// Candidate loader: deliberately not wired into live travel.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base = new URL('../../data/world/networks/candidates/T2/', import.meta.url);
const expectedSha = '13965bb67636769e9fe5ada4323920f6b2492193efd1f77b2178f45156af502a';
export function loadTravelCandidate() {
 const raw = readFileSync(new URL('T2-vue-active.json',base));
 const candidate = JSON.parse(readFileSync(new URL('travel-candidate.json',base),'utf8'));
 const sha = createHash('sha256').update(raw).digest('hex');
 if (sha!==expectedSha || candidate.networkSha256!==sha || candidate.schema!=='bb-travel-candidate-v1' || candidate.status!=='experimental_not_for_runtime') throw Error('Invalid T2 candidate provenance');
 const graph=JSON.parse(raw), edges=new Map(graph.edges.map(e=>[e.id,e]));
 const towns=Object.keys(graph.nodes).filter(id=>/^BB-D\d+$/.test(id));
 const townSet=new Set(towns), routes=new Map(towns.map(id=>[id,new Map()]));
 for(const c of candidate.connections){
  if(!townSet.has(c.origin)||!townSet.has(c.destination)||c.origin===c.destination||routes.get(c.origin).has(c.destination)||!Array.isArray(c.segments)||!c.segments.length) throw Error('Invalid candidate connection');
  let at=c.origin;const categories=[];let distance=0;
  for(const id of c.segments){
   const e=edges.get(id);
   if(!e)throw Error('Unknown T2 segment '+id);
   if(e.from===at)at=e.to;
   else if(e.bidirectional&&e.to===at)at=e.from;
   else throw Error('Discontinuous T2 route '+id);
   if(townSet.has(at)&&at!==c.destination)throw Error('Intermediate locality '+at);
   categories.push(e.category);distance+=e.lengthBB;
  }
  if(at!==c.destination||Math.abs(distance-c.distance)>1e-7||JSON.stringify(categories)!==JSON.stringify(c.categories)||c.maritime!==categories.some(x=>x.startsWith('LM-'))||c.portTransfer!==categories.includes('TM'))throw Error('Invalid candidate route metadata');
  routes.get(c.origin).set(c.destination,Object.freeze({...c,segments:Object.freeze([...c.segments]),categories:Object.freeze(categories),sources:Object.freeze([...c.sources])}));
 }
 for(const [origin,targets] of routes){
  if(!targets.size)throw Error('Isolated locality '+origin);
  for(const target of targets.keys())if(!routes.get(target).has(origin))throw Error('Asymmetric candidate connection');
 }
 const queue=[towns[0]],seen=new Set(queue);
 for(const origin of queue)for(const target of routes.get(origin).keys())if(!seen.has(target)){seen.add(target);queue.push(target);}
 if(seen.size!==towns.length)throw Error('Disconnected candidate network');
 return Object.freeze({networkSha256:sha,adjacent:origin=>[...(routes.get(origin)?.keys()||[])].sort(),route:(origin,destination)=>routes.get(origin)?.get(destination)??null});
}
