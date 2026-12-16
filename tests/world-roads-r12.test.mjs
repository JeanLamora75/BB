import test from 'node:test';
import assert from 'node:assert/strict';
import { pilot } from '../data/world/geography/pilot.mjs';
import { roadsR12 } from '../data/world/networks/legacy/R12.mjs';
import { roadsR12Maritime } from '../data/world/networks/legacy/R12-maritime.mjs';
import { generateRegion } from '../scripts/world/runtime/roads/generate-r01.mjs';
import { generateR12Maritime } from '../scripts/world/runtime/roads/generate-r12-maritime.mjs';
import { r12Anchor,r12Prior } from '../scripts/world/runtime/roads/r12-context.mjs';
import { roadSegmentsForView } from '../dist/world/presentation/road-layer.mjs';
let territories=new Set(['HI']);
const destinations=pilot.destinations.filter(d=>territories.has(d.territoryId));
const nodes=new Map(roadsR12.nodes.map(n=>[n.id,n]));
const eps = 1e-6;
const delta = (a,b) => ({x:a.x-b.x,y:a.y-b.y});
const det = (a,b) => a.x*b.y-a.y*b.x;
const dot = (a,b) => a.x*b.x+a.y*b.y;
const at = (a,b,t) => ({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});
const polygons = pilot.surfaces.map(s => {
  const all=s.rings.flat();
  return {...s, minX:Math.min(...all.map(p=>p.x)),maxX:Math.max(...all.map(p=>p.x)),
    minY:Math.min(...all.map(p=>p.y)),maxY:Math.max(...all.map(p=>p.y))};
});
const inBounds = (p,s) => p.x>=s.minX-eps && p.x<=s.maxX+eps && p.y>=s.minY-eps && p.y<=s.maxY+eps;
function contains(p,s) {
  if (!inBounds(p,s)) return false;
  let winding=0;
  for (const ring of s.rings) {
    let count=0;
    for (let i=0;i<ring.length;i++) {
      const a=ring[i], b=ring[(i+1)%ring.length], v=delta(b,a), w=delta(p,a), len=dot(v,v);
      if (len>0 && Math.abs(det(v,w))<=eps*Math.sqrt(len) && dot(v,w)>=-eps && dot(v,w)<=len+eps) return true;
      if(a.y<=p.y && b.y>p.y && det(v,w)>0) count++;
      if(a.y>p.y && b.y<=p.y && det(v,w)<0) count--;
    }
    if(count!==0)winding++;
  }
  return winding%2===1;
}
function cuts(a,b,c,d) {
  const v=delta(b,a), w=delta(d,c), q=delta(c,a), div=det(v,w);
  if(Math.abs(div)>1e-9) {
    const t=det(q,w)/div, u=det(q,v)/div;
    return t>=-eps&&t<=1+eps&&u>=-eps&&u<=1+eps?[Math.max(0,Math.min(1,t))]:[];
  }
  if(Math.abs(det(v,q))>eps*Math.sqrt(dot(v,v)))return [];
  return [c,d].map(p=>dot(delta(p,a),v)/dot(v,v)).filter(t=>t>=-eps&&t<=1+eps).map(t=>Math.max(0,Math.min(1,t)));
}
function auditSegment(a,b,marine) {
  const relevant=polygons.filter(s=>s.maxX>=Math.min(a.x,b.x)-eps&&s.minX<=Math.max(a.x,b.x)+eps&&s.maxY>=Math.min(a.y,b.y)-eps&&s.minY<=Math.max(a.y,b.y)+eps);
  const ts=[0,1];
  for(const s of relevant)for(const ring of s.rings)for(let i=0;i<ring.length;i++)ts.push(...cuts(a,b,ring[i],ring[(i+1)%ring.length]));
  ts.sort((x,y)=>x-y);
  assert.ok(relevant.some(s=>territories.has(s.territoryId)&&contains(a,s)));
  assert.ok(relevant.some(s=>territories.has(s.territoryId)&&contains(b,s)));
  for(let i=1;i<ts.length;i++) {
    if(ts[i]-ts[i-1]<1e-8)continue;
    const point=at(a,b,(ts[i]+ts[i-1])/2);
    const onLand=relevant.some(s=>(marine||territories.has(s.territoryId))&&contains(point,s));
    assert.equal(onLand,!marine,'Obstacle géométrique');
  }
}





const networks=[r12Anchor,...r12Prior,roadsR12,roadsR12Maritime];
const allNodes=new Map(networks.flatMap(n=>n.nodes).map(n=>[n.id,n]));
const all=networks.flatMap(n=>n.segments),fresh=[...roadsR12.segments,...roadsR12Maritime.segments];
function adjacency(ss){const a=new Map();for(const s of ss){assert.ok(s.from!==s.to);if(!a.has(s.from))a.set(s.from,new Set());if(!a.has(s.to))a.set(s.to,new Set());a.get(s.from).add(s.to);a.get(s.to).add(s.from);}return a;}
function reachable(adj,id){const seen=new Set(),todo=[id];while(todo.length){const n=todo.pop();if(seen.has(n))continue;seen.add(n);todo.push(...(adj.get(n)||[]));}return seen;}
test('R12 : cinq destinations inchangées et réseau interne connexe',()=>{
 assert.deepEqual(['M','V','P'].map(c=>destinations.filter(d=>d.category===c).length),[1,2,2]);
 for(const d of destinations){const n=nodes.get(d.id);assert.equal(n.kind,'destination');assert.equal(n.x,d.x);assert.equal(n.y,d.y);}
 assert.equal(nodes.size,14);assert.equal(roadsR12.segments.length,13);
 assert.deepEqual(roadsR12.report.counts,{RP:0,RS:4,CH:5,'LM-L':4,'LM-M':0});
 assert.equal(roadsR12.report.interregionalCandidates.length,0);
 assert.equal(reachable(adjacency(roadsR12.segments),destinations[0].id).size,nodes.size);
});
test('R12 : audit géométrique indépendant des 16 segments',()=>{
 for(const s of fresh){const old=territories;try{territories=new Set(pilot.regions.filter(r=>s.regionIds.includes(r.regionId)).flatMap(r=>r.territoryIds));assert.equal(s.bidirectional,true);auditSegment(allNodes.get(s.from),allNodes.get(s.to),s.category.startsWith('LM-'));}finally{territories=old;}}
});
test('R12 : intersections terrestres sans conflit dans le périmètre d’ancrage',()=>{
 const land=all.filter(s=>!s.category.startsWith('LM-'));
 for(const s of fresh.filter(s=>!s.category.startsWith('LM-')))for(const t of land){if(s.id===t.id)continue;const a=allNodes.get(s.from),b=allNodes.get(s.to),c=allNodes.get(t.from),d=allNodes.get(t.to),ts=cuts(a,b,c,d),us=cuts(c,d,a,b);assert.ok(!ts.some(x=>x>eps&&x<1-eps)&&!us.some(x=>x>eps&&x<1-eps));if(ts.length&&us.length)assert.ok([s.from,s.to].some(id=>id===t.from||id===t.to));}
});
test('R12 : reproductibilité exacte et sinuosité',()=>{
 assert.deepEqual(generateRegion(pilot,'R12'),roadsR12);
 assert.deepEqual(generateR12Maritime(pilot,r12Anchor,roadsR12,r12Prior),roadsR12Maritime);
 const {ratios}=roadsR12.report;assert.equal(ratios.RP.count,0);assert.ok(ratios.RS.max<=1.25&&ratios.CH.max<=1.40);
});
test('R12 : raccordement majeur Miami–Kapaa et degrés souples',()=>{
 const m=roadsR12Maritime;assert.equal(m.nodes.length,2);assert.equal(m.segments.length,3);assert.equal(m.routes.length,1);assert.equal(m.segments.filter(s=>s.category==='LM-M').length,1);assert.equal(m.report.from,'Miami');assert.equal(m.report.to,'Kapaa');assert.ok(Math.abs(m.segments.reduce((v,s)=>v+s.lengthBB,0)-m.routes[0].lengthBB)<eps);
 const adj=adjacency(all),seen=reachable(adj,m.routes[0].from);
 for(const d of destinations)assert.ok(seen.has(d.id));
 assert.deepEqual(destinations.map(d=>[d.americanName,adj.get(d.id).size]),[['Honolulu',2],['Kapaa',2],['Hilo',1],['Molokai',2],['Hana',2]]);
 assert.ok(adj.get(m.routes[0].from).size<=4);
});
test('R12 : visibilité progressive, masquage et exclusion région inconnue',()=>{
 const sea=roadsR12Maritime.segments.find(s=>s.category==='LM-M'),world=roadSegmentsForView({kind:'world'});
 assert.ok(world.some(s=>s.id===sea.id));assert.equal(new Set(world.map(s=>s.id)).size,world.length);
 for(const regionId of ['R08','R12']){const v={kind:'region',regionId};assert.ok(roadSegmentsForView(v,true,1).some(s=>s.id===sea.id));assert.ok(roadSegmentsForView(v,true,2.2).every(s=>s.regionIds.includes(regionId)));assert.equal(roadSegmentsForView(v,false).length,0);}
 const v={kind:'region',regionId:'R12'};assert.ok(roadSegmentsForView(v,true,2.2).length>roadSegmentsForView(v,true,1).length);
 assert.equal(roadSegmentsForView({kind:'region',regionId:'R99'}).length,0);
});
test('World Map : 340 destinations et graphe cumulé connexe',()=>{
 const unique=new Map();for(const {regionId} of pilot.regions)for(const s of roadSegmentsForView({kind:'region',regionId},true,2.2))unique.set(s.id,s);
 const segments=[...unique.values()],adj=adjacency(segments),seen=reachable(adj,pilot.destinations[0].id);
 assert.equal(segments.length,707);assert.equal(adj.size,556);assert.equal(seen.size,adj.size);
 assert.equal(pilot.destinations.length,340);for(const d of pilot.destinations)assert.ok(seen.has(d.id));
 assert.equal(segments.filter(s=>s.category==='LM-M').length,3);
});
