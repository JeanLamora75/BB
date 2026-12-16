import test from 'node:test';
import assert from 'node:assert/strict';
import { pilot } from '../data/world/geography/pilot.mjs';
import { roadsR01 } from '../data/world/networks/legacy/R01.mjs';
import { roadsR02 } from '../data/world/networks/legacy/R02.mjs';
import { roadsR01R02 } from '../data/world/networks/legacy/R01-R02.mjs';
import { generateR01, generateR02, hasProtectedCorrections } from '../scripts/world/runtime/roads/generate-r01.mjs';
import { generateR01R02 } from '../scripts/world/runtime/roads/generate-r01-r02.mjs';
import { roadSegmentsForView } from '../dist/world/presentation/road-layer.mjs';

let territories = new Set(pilot.regions.find(r=>r.regionId==='R02').territoryIds);
const destinations = pilot.destinations.filter(d=>territories.has(d.territoryId));
const nodes = new Map(roadsR02.nodes.map(n=>[n.id,n]));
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

test('R02 : corpus 33 destinations et ancrages exacts',()=>{
 assert.deepEqual(['M','V','P'].map(c=>destinations.filter(d=>d.category===c).length),[5,16,12]);
 assert.equal(roadsR02.nodes.filter(n=>n.kind==='destination').length,33);
 for(const d of destinations){const n=nodes.get(d.id);assert.equal(n.kind,'destination');assert.equal(n.x,d.x);assert.equal(n.y,d.y);}
});
test('R02 : géométrie indépendante des 48 segments',()=>{
 for(const s of roadsR02.segments){assert.equal(s.bidirectional,true);auditSegment(nodes.get(s.from),nodes.get(s.to),s.category.startsWith('LM-'));}
});
test('R02 : graphe connexe et unicité',()=>{
 const adjacency=new Map([...nodes.keys()].map(id=>[id,new Set()])),keys=new Set();
 for(const s of roadsR02.segments){assert.ok(s.from!==s.to);const k=[s.from,s.to].sort().join('/');assert.ok(!keys.has(k));keys.add(k);adjacency.get(s.from).add(s.to);adjacency.get(s.to).add(s.from);}
 const reached=new Set(),pending=[destinations[0].id];
 while(pending.length){const id=pending.pop();if(reached.has(id))continue;reached.add(id);pending.push(...adjacency.get(id));}
 assert.equal(reached.size,nodes.size);
});
test('R02 : intersections consolidées',()=>{
 const land=roadsR02.segments.filter(s=>!s.category.startsWith('LM-'));
 for(let i=0;i<land.length;i++)for(let j=i+1;j<land.length;j++){
  const s=land[i],t=land[j],a=nodes.get(s.from),b=nodes.get(s.to),c=nodes.get(t.from),d=nodes.get(t.to);
  const ts=cuts(a,b,c,d),us=cuts(c,d,a,b);
  assert.ok(!ts.some(x=>x>eps&&x<1-eps)&&!us.some(x=>x>eps&&x<1-eps));
  if(ts.length&&us.length)assert.ok([s.from,s.to].some(id=>id===t.from||id===t.to));
 }
});
test('R02 : sinuosité et reproductibilité ; R01 inchangé',()=>{
 assert.deepEqual(generateR01(pilot),roadsR01);assert.deepEqual(generateR02(pilot),roadsR02);
 const {ratios}=roadsR02.report;assert.ok(ratios.RP.max<=1.15&&ratios.RS.max<=1.25&&ratios.CH.max<=1.40);
 assert.equal(hasProtectedCorrections(roadsR02),false);
});
test('R01-R02 : huit portions, géométrie et graphe commun',()=>{
 const allNodes=new Map([...roadsR01.nodes,...roadsR02.nodes,...roadsR01R02.nodes].map(n=>[n.id,n]));
 const all=[...roadsR01.segments,...roadsR02.segments,...roadsR01R02.segments];
 const adj=new Map([...allNodes.keys()].map(id=>[id,new Set()]));
 assert.equal(new Set(all.map(s=>s.id)).size,all.length);
 assert.equal(roadsR01R02.routes.length,4);assert.equal(roadsR01R02.segments.length,8);
 for(const s of all){assert.ok(allNodes.has(s.from)&&allNodes.has(s.to));adj.get(s.from).add(s.to);adj.get(s.to).add(s.from);}
 const reached=new Set(),todo=[roadsR01.nodes[0].id];
 while(todo.length){const id=todo.pop();if(reached.has(id))continue;reached.add(id);todo.push(...adj.get(id));}
 assert.equal(reached.size,allNodes.size);
 const old=territories;
 try{for(const s of roadsR01R02.segments){territories=new Set(pilot.regions.find(r=>r.regionId===s.regionIds[0]).territoryIds);auditSegment(allNodes.get(s.from),allNodes.get(s.to),false);}}finally{territories=old;}
 for(const n of roadsR01R02.nodes)assert.equal(adj.get(n.id).size,2);
 for(const route of roadsR01R02.routes){const parts=roadsR01R02.segments.filter(s=>s.routeId===route.id);assert.equal(parts.length,2);assert.ok(parts.every(s=>s.category===route.category));assert.ok(Math.abs(parts.reduce((v,s)=>v+s.lengthBB,0)-route.lengthBB)<eps);}
});
test('R01-R02 : aucun nouveau carrefour implicite ni recouvrement',()=>{
 const allNodes=new Map([...roadsR01.nodes,...roadsR02.nodes,...roadsR01R02.nodes].map(n=>[n.id,n]));
 const all=[...roadsR01.segments,...roadsR02.segments,...roadsR01R02.segments].filter(s=>!s.category.startsWith('LM-'));
 for(const s of roadsR01R02.segments)for(const t of all){
  if(s.id===t.id)continue;const a=allNodes.get(s.from),b=allNodes.get(s.to),c=allNodes.get(t.from),d=allNodes.get(t.to),ts=cuts(a,b,c,d),us=cuts(c,d,a,b);
  assert.ok(!ts.some(x=>x>eps&&x<1-eps)&&!us.some(x=>x>eps&&x<1-eps));
  if(ts.length&&us.length)assert.ok([s.from,s.to].some(id=>id===t.from||id===t.to));
 }
 assert.deepEqual(generateR01R02(pilot,roadsR01,roadsR02),roadsR01R02);
});
test('R01-R02 : filtrage monde/région/zoom, sans doublon',()=>{
 for(const regionId of ['R01','R02']){
  const view={kind:'region',regionId},regional=roadSegmentsForView(view,true,1),local=roadSegmentsForView(view,true,2.2);
  assert.ok(regional.length>0&&local.length>regional.length);
  assert.ok(local.every(s=>s.regionIds.includes(regionId)));
  assert.equal(roadSegmentsForView(view,false).length,0);
 }
 const world=roadSegmentsForView({kind:'world'});assert.ok(world.length>=17);
 assert.equal(new Set(world.map(s=>s.id)).size,world.length);
 assert.equal(roadSegmentsForView({kind:'region',regionId:'R99'}).length,0);
});
