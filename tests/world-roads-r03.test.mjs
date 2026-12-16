import test from 'node:test';
import assert from 'node:assert/strict';
import { pilot } from '../data/world/geography/pilot.mjs';
import { roadsR01 } from '../data/world/networks/legacy/R01.mjs';
import { roadsR02 } from '../data/world/networks/legacy/R02.mjs';
import { roadsR03 } from '../data/world/networks/legacy/R03.mjs';
import { roadsR01R02 } from '../data/world/networks/legacy/R01-R02.mjs';
import { roadsR01R03 } from '../data/world/networks/legacy/R01-R03.mjs';
import { roadsR02R03 } from '../data/world/networks/legacy/R02-R03.mjs';
import { generateR01,generateR02,generateR03,hasProtectedCorrections } from '../scripts/world/runtime/roads/generate-r01.mjs';
import { generateR01R02,generateRegionalLinks } from '../scripts/world/runtime/roads/generate-r01-r02.mjs';
import { roadSegmentsForView } from '../dist/world/presentation/road-layer.mjs';
let territories=new Set(pilot.regions.find(r=>r.regionId==='R03').territoryIds);
const destinations=pilot.destinations.filter(d=>territories.has(d.territoryId));
const nodes=new Map(roadsR03.nodes.map(n=>[n.id,n]));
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


const networks=[roadsR01,roadsR02,roadsR03,roadsR01R02,roadsR01R03,roadsR02R03];
const allNodes=new Map(networks.flatMap(n=>n.nodes).map(n=>[n.id,n]));
const all=networks.flatMap(n=>n.segments);
const other=n=>({nodes:n.nodes,segments:n.segments,routes:[]});
test('R03 : corpus, catégories et ancrages exacts',()=>{
 assert.deepEqual(['M','V','P'].map(c=>destinations.filter(d=>d.category===c).length),[2,12,6]);
 assert.equal(nodes.size,20);
 for(const d of destinations){const n=nodes.get(d.id);assert.equal(n.kind,'destination');assert.equal(n.x,d.x);assert.equal(n.y,d.y);}
 assert.equal(roadsR03.segments.length,23);
 assert.equal(roadsR03.segments.filter(s=>s.category.startsWith('LM-')).length,0);
});
test('R03 : géométrie indépendante des voies internes et raccordements',()=>{
 const old=territories;
 try{for(const s of [...roadsR03.segments,...roadsR01R03.segments,...roadsR02R03.segments]){territories=new Set(pilot.regions.find(r=>r.regionId===s.regionIds[0]).territoryIds);assert.equal(s.bidirectional,true);auditSegment(allNodes.get(s.from),allNodes.get(s.to),false);}}finally{territories=old;}
});
test('R03 : graphe interne et cumulé connexes et identifiants uniques',()=>{
 for(const [ns,ss] of [[nodes,roadsR03.segments],[allNodes,all]]){
  assert.equal(new Set(ss.map(s=>s.id)).size,ss.length);
  const adj=new Map([...ns.keys()].map(id=>[id,new Set()]));
  for(const s of ss){assert.ok(ns.has(s.from)&&ns.has(s.to)&&s.from!==s.to);adj.get(s.from).add(s.to);adj.get(s.to).add(s.from);}
  const reached=new Set(),todo=[ns.keys().next().value];
  while(todo.length){const id=todo.pop();if(reached.has(id))continue;reached.add(id);todo.push(...adj.get(id));}
  assert.equal(reached.size,ns.size);
 }
 assert.equal(allNodes.size,132);
 assert.equal(all.length,160);
 assert.equal([...allNodes.values()].filter(n=>n.kind==='destination').length,81);
});
test('R03 : intersections terrestres et tronçons communs consolidés',()=>{
 const land=all.filter(s=>!s.category.startsWith('LM-'));
 const fresh=[...roadsR03.segments,...roadsR02R03.segments,...roadsR01R03.segments];
 for(const s of fresh)for(const t of land){if(s.id===t.id)continue;const a=allNodes.get(s.from),b=allNodes.get(s.to),c=allNodes.get(t.from),d=allNodes.get(t.to),ts=cuts(a,b,c,d),us=cuts(c,d,a,b);
 assert.ok(!ts.some(x=>x>eps&&x<1-eps)&&!us.some(x=>x>eps&&x<1-eps));
 if(ts.length&&us.length)assert.ok([s.from,s.to].some(id=>id===t.from||id===t.to));
 }
});
test('R03 : sinuosité et reproductibilité des six référentiels',()=>{
 assert.deepEqual(generateR01(pilot),roadsR01);assert.deepEqual(generateR02(pilot),roadsR02);assert.deepEqual(generateR03(pilot),roadsR03);
 assert.deepEqual(generateR01R02(pilot,roadsR01,roadsR02),roadsR01R02);
 const l13=generateRegionalLinks(pilot,roadsR01,roadsR03,[other(roadsR02),roadsR01R02]);
 assert.deepEqual(l13,roadsR01R03);
 assert.deepEqual(generateRegionalLinks(pilot,roadsR02,roadsR03,[other(roadsR01),roadsR01R02,l13]),roadsR02R03);
 const {ratios}=roadsR03.report;assert.ok(ratios.RP.max<=1.15&&ratios.RS.max<=1.25&&ratios.CH.max<=1.4);
});
test('R03 : raccordements, portions, degrés et réserve R01–R03',()=>{
 assert.equal(roadsR01R03.routes.length,0);assert.equal(roadsR02R03.routes.length,3);assert.equal(roadsR02R03.segments.length,6);
 for(const route of roadsR02R03.routes){const parts=roadsR02R03.segments.filter(s=>s.routeId===route.id);assert.equal(parts.length,2);assert.ok(parts.every(s=>s.category===route.category));assert.ok(Math.abs(parts.reduce((v,s)=>v+s.lengthBB,0)-route.lengthBB)<eps);}
 const adj=new Map([...allNodes.keys()].map(id=>[id,new Set()]));
 for(const s of all){adj.get(s.from).add(s.to);adj.get(s.to).add(s.from);}
 for(const d of destinations){const degree=adj.get(d.id).size;assert.ok(degree>=({M:3,V:2,P:1})[d.category]&&degree<=({M:6,V:4,P:2})[d.category]);}
});
test('R03 : visibilité, niveau local et exclusion région inconnue',()=>{
 const v={kind:'region',regionId:'R03'};
 assert.ok(roadSegmentsForView(v,true,1).length>0);
 assert.ok(roadSegmentsForView(v,true,2.2).length>roadSegmentsForView(v,true,1).length);
 assert.ok(roadSegmentsForView(v,true,2.2).every(s=>s.regionIds.includes('R03')));
 assert.equal(roadSegmentsForView(v,false).length,0);
 assert.equal(roadSegmentsForView({kind:'region',regionId:'R99'}).length,0);
 const world=roadSegmentsForView({kind:'world'});assert.equal(new Set(world.map(s=>s.id)).size,world.length);assert.ok(world.length>=all.filter(s=>['RP','LM-M'].includes(s.category)).length);
});
