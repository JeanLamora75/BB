import test from 'node:test';
import assert from 'node:assert/strict';
import { pilot } from '../data/world/geography/pilot.mjs';
import { roadsR01 } from '../data/world/networks/legacy/R01.mjs';
import { roadsR02 } from '../data/world/networks/legacy/R02.mjs';
import { roadsR03 } from '../data/world/networks/legacy/R03.mjs';
import { roadsR04 } from '../data/world/networks/legacy/R04.mjs';
import { roadsR01R02 } from '../data/world/networks/legacy/R01-R02.mjs';
import { roadsR01R03 } from '../data/world/networks/legacy/R01-R03.mjs';
import { roadsR02R03 } from '../data/world/networks/legacy/R02-R03.mjs';
import { roadsR01R04 } from '../data/world/networks/legacy/R01-R04.mjs';
import { roadsR02R04 } from '../data/world/networks/legacy/R02-R04.mjs';
import { roadsR03R04 } from '../data/world/networks/legacy/R03-R04.mjs';
import { roadsR04Maritime } from '../data/world/networks/legacy/R04-maritime.mjs';
import { generateRegion } from '../scripts/world/runtime/roads/generate-r01.mjs';
import { generateRegionalLinks } from '../scripts/world/runtime/roads/generate-r01-r02.mjs';
import { generateR04Maritime } from '../scripts/world/runtime/roads/generate-r04-maritime.mjs';
import { roadSegmentsForView } from '../dist/world/presentation/road-layer.mjs';
let territories=new Set(pilot.regions.find(r=>r.regionId==='R04').territoryIds);
const destinations=pilot.destinations.filter(d=>territories.has(d.territoryId));
const nodes=new Map(roadsR04.nodes.map(n=>[n.id,n]));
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



const networks=[roadsR01,roadsR02,roadsR03,roadsR04,roadsR01R02,roadsR01R03,roadsR02R03,roadsR01R04,roadsR02R04,roadsR03R04,roadsR04Maritime],allNodes=new Map(networks.flatMap(n=>n.nodes).map(n=>[n.id,n])),all=networks.flatMap(n=>n.segments);
const fresh=[roadsR04,roadsR01R04,roadsR02R04,roadsR03R04,roadsR04Maritime],other=n=>({nodes:n.nodes,segments:n.segments,routes:[]});
function adjacency(ns,ss){const adj=new Map([...ns.keys()].map(id=>[id,new Set()]));for(const s of ss){assert.ok(ns.has(s.from)&&ns.has(s.to)&&s.from!==s.to);adj.get(s.from).add(s.to);adj.get(s.to).add(s.from);}return adj;}
test('R04 : corpus, catégories, ancrages',()=>{
 assert.deepEqual(['M','V','P'].map(c=>destinations.filter(d=>d.category===c).length),[5,27,8]);
 for(const d of destinations){const n=nodes.get(d.id);assert.equal(n.kind,'destination');assert.equal(n.x,d.x);assert.equal(n.y,d.y);}
 assert.equal(nodes.size,49);assert.equal(roadsR04.segments.length,62);
 assert.deepEqual(roadsR04.report.counts,{RP:5,RS:47,CH:9,'LM-L':1,'LM-M':0});
});
test('R04 : audit géométrique indépendant',()=>{
 for(const s of fresh.flatMap(n=>n.segments)){const old=territories;try{territories=new Set(pilot.regions.filter(r=>s.regionIds.includes(r.regionId)).flatMap(r=>r.territoryIds));assert.equal(s.bidirectional,true);auditSegment(allNodes.get(s.from),allNodes.get(s.to),s.category.startsWith('LM-'));}finally{territories=old;}}
});
test('R04 : connexité interne et cumulée, identifiants uniques',()=>{
 for(const [ns,ss] of [[nodes,roadsR04.segments],[allNodes,all]]){assert.equal(new Set(ss.map(s=>s.id)).size,ss.length);const adj=adjacency(ns,ss),seen=new Set(),todo=[ns.keys().next().value];while(todo.length){const id=todo.pop();if(seen.has(id))continue;seen.add(id);todo.push(...adj.get(id));}assert.equal(seen.size,ns.size);}
 assert.equal(allNodes.size,183);assert.equal(all.length,225);assert.equal([...allNodes.values()].filter(n=>n.kind==='destination').length,121);
});
test('R04 : intersections terrestres consolidées',()=>{
 const land=all.filter(s=>!s.category.startsWith('LM-'));
 for(const s of fresh.flatMap(n=>n.segments).filter(s=>!s.category.startsWith('LM-')))for(const t of land){if(s.id===t.id)continue;const a=allNodes.get(s.from),b=allNodes.get(s.to),c=allNodes.get(t.from),d=allNodes.get(t.to),ts=cuts(a,b,c,d),us=cuts(c,d,a,b);assert.ok(!ts.some(x=>x>eps&&x<1-eps)&&!us.some(x=>x>eps&&x<1-eps));if(ts.length&&us.length)assert.ok([s.from,s.to].some(id=>id===t.from||id===t.to));}
});
test('R04 : reproductibilité des onze référentiels',()=>{
 const [a,b,c,d]=[roadsR01,roadsR02,roadsR03,roadsR04];for(const n of [a,b,c,d])assert.deepEqual(generateRegion(pilot,n.regionId),n);
 const ab=generateRegionalLinks(pilot,a,b),ac=generateRegionalLinks(pilot,a,c,[other(b),ab]),bc=generateRegionalLinks(pilot,b,c,[other(a),ab,ac]);assert.deepEqual(ab,roadsR01R02);assert.deepEqual(ac,roadsR01R03);assert.deepEqual(bc,roadsR02R03);
 const prior=[ab,ac,bc],ad=generateRegionalLinks(pilot,a,d,[other(b),other(c),...prior]),bd=generateRegionalLinks(pilot,b,d,[other(a),other(c),...prior,ad]),cd=generateRegionalLinks(pilot,c,d,[other(a),other(b),...prior,ad,bd]);
 assert.deepEqual(ad,roadsR01R04);assert.deepEqual(bd,roadsR02R04);assert.deepEqual(cd,roadsR03R04);assert.deepEqual(generateR04Maritime(pilot,[a,b,c],d,prior),roadsR04Maritime);
 const ratios=d.report.ratios;assert.ok(ratios.RP.max<=1.15&&ratios.RS.max<=1.25&&ratios.CH.max<=1.4);
});
test('R04 : désenclavement et degrés',()=>{
 assert.ok([roadsR01R04,roadsR02R04,roadsR03R04].every(n=>n.routes.length===0));const m=roadsR04Maritime;assert.equal(m.nodes.length,2);assert.equal(m.segments.length,3);assert.equal(m.segments.filter(s=>s.category==='LM-M').length,1);assert.equal(m.routes.length,1);assert.ok(Math.abs(m.segments.reduce((v,s)=>v+s.lengthBB,0)-m.routes[0].lengthBB)<eps);
 const adj=adjacency(allNodes,all),out=destinations.filter(d=>adj.get(d.id).size<({M:3,V:2,P:1})[d.category]||adj.get(d.id).size>({M:6,V:4,P:2})[d.category]);assert.deepEqual(out.map(d=>d.americanName),['Ardmore']);
});
test('R04 : visibilité LM-M au monde et dans ses régions',()=>{
 const world=roadSegmentsForView({kind:'world'});assert.equal(new Set(world.map(s=>s.id)).size,world.length);assert.ok(world.length>=all.filter(s=>['RP','LM-M'].includes(s.category)).length);const sea=roadsR04Maritime.segments.find(s=>s.category==='LM-M');assert.ok(world.some(s=>s.id===sea.id));
 for(const regionId of ['R02','R04']){const v={kind:'region',regionId};assert.ok(roadSegmentsForView(v).some(s=>s.id===sea.id));assert.ok(roadSegmentsForView(v,true,2.2).every(s=>s.regionIds.includes(regionId)));assert.equal(roadSegmentsForView(v,false).length,0);}
 assert.equal(roadSegmentsForView({kind:'region',regionId:'R99'}).length,0);
});
