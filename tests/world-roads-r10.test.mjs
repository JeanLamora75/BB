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
import { roadsR05 } from '../data/world/networks/legacy/R05.mjs';
import { roadsR01R05 } from '../data/world/networks/legacy/R01-R05.mjs';
import { roadsR02R05 } from '../data/world/networks/legacy/R02-R05.mjs';
import { roadsR03R05 } from '../data/world/networks/legacy/R03-R05.mjs';
import { roadsR04R05 } from '../data/world/networks/legacy/R04-R05.mjs';
import { roadsR06 } from '../data/world/networks/legacy/R06.mjs';
import { roadsR01R06 } from '../data/world/networks/legacy/R01-R06.mjs';
import { roadsR02R06 } from '../data/world/networks/legacy/R02-R06.mjs';
import { roadsR03R06 } from '../data/world/networks/legacy/R03-R06.mjs';
import { roadsR04R06 } from '../data/world/networks/legacy/R04-R06.mjs';
import { roadsR05R06 } from '../data/world/networks/legacy/R05-R06.mjs';
import { roadsR07 } from '../data/world/networks/legacy/R07.mjs';
import { roadsR01R07 } from '../data/world/networks/legacy/R01-R07.mjs';
import { roadsR02R07 } from '../data/world/networks/legacy/R02-R07.mjs';
import { roadsR03R07 } from '../data/world/networks/legacy/R03-R07.mjs';
import { roadsR04R07 } from '../data/world/networks/legacy/R04-R07.mjs';
import { roadsR05R07 } from '../data/world/networks/legacy/R05-R07.mjs';
import { roadsR06R07 } from '../data/world/networks/legacy/R06-R07.mjs';
import { roadsR08 } from '../data/world/networks/legacy/R08.mjs';
import { roadsR01R08 } from '../data/world/networks/legacy/R01-R08.mjs';
import { roadsR02R08 } from '../data/world/networks/legacy/R02-R08.mjs';
import { roadsR03R08 } from '../data/world/networks/legacy/R03-R08.mjs';
import { roadsR04R08 } from '../data/world/networks/legacy/R04-R08.mjs';
import { roadsR05R08 } from '../data/world/networks/legacy/R05-R08.mjs';
import { roadsR06R08 } from '../data/world/networks/legacy/R06-R08.mjs';
import { roadsR07R08 } from '../data/world/networks/legacy/R07-R08.mjs';
import { roadsR09 } from '../data/world/networks/legacy/R09.mjs';
import { roadsR01R09 } from '../data/world/networks/legacy/R01-R09.mjs';
import { roadsR02R09 } from '../data/world/networks/legacy/R02-R09.mjs';
import { roadsR03R09 } from '../data/world/networks/legacy/R03-R09.mjs';
import { roadsR04R09 } from '../data/world/networks/legacy/R04-R09.mjs';
import { roadsR05R09 } from '../data/world/networks/legacy/R05-R09.mjs';
import { roadsR06R09 } from '../data/world/networks/legacy/R06-R09.mjs';
import { roadsR07R09 } from '../data/world/networks/legacy/R07-R09.mjs';
import { roadsR08R09 } from '../data/world/networks/legacy/R08-R09.mjs';
import { roadsR10 } from '../data/world/networks/legacy/R10.mjs';
import { roadsR01R10 } from '../data/world/networks/legacy/R01-R10.mjs';
import { roadsR02R10 } from '../data/world/networks/legacy/R02-R10.mjs';
import { roadsR03R10 } from '../data/world/networks/legacy/R03-R10.mjs';
import { roadsR04R10 } from '../data/world/networks/legacy/R04-R10.mjs';
import { roadsR05R10 } from '../data/world/networks/legacy/R05-R10.mjs';
import { roadsR06R10 } from '../data/world/networks/legacy/R06-R10.mjs';
import { roadsR07R10 } from '../data/world/networks/legacy/R07-R10.mjs';
import { roadsR08R10 } from '../data/world/networks/legacy/R08-R10.mjs';
import { roadsR09R10 } from '../data/world/networks/legacy/R09-R10.mjs';
import { generateRegion } from '../scripts/world/runtime/roads/generate-r01.mjs';
import { generateRegionalLinks } from '../scripts/world/runtime/roads/generate-r01-r02.mjs';
import { roadSegmentsForView } from '../dist/world/presentation/road-layer.mjs';
let territories=new Set(pilot.regions.find(r=>r.regionId==='R10').territoryIds);
const destinations=pilot.destinations.filter(d=>territories.has(d.territoryId));
const nodes=new Map(roadsR10.nodes.map(n=>[n.id,n]));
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




const networks=[roadsR01,roadsR02,roadsR03,roadsR04,roadsR01R02,roadsR01R03,roadsR02R03,roadsR01R04,roadsR02R04,roadsR03R04,roadsR04Maritime,roadsR05,roadsR01R05,roadsR02R05,roadsR03R05,roadsR04R05,roadsR06,roadsR01R06,roadsR02R06,roadsR03R06,roadsR04R06,roadsR05R06,roadsR07,roadsR01R07,roadsR02R07,roadsR03R07,roadsR04R07,roadsR05R07,roadsR06R07,roadsR08,roadsR01R08,roadsR02R08,roadsR03R08,roadsR04R08,roadsR05R08,roadsR06R08,roadsR07R08,roadsR09,roadsR01R09,roadsR02R09,roadsR03R09,roadsR04R09,roadsR05R09,roadsR06R09,roadsR07R09,roadsR08R09,roadsR10,roadsR01R10,roadsR02R10,roadsR03R10,roadsR04R10,roadsR05R10,roadsR06R10,roadsR07R10,roadsR08R10,roadsR09R10],allNodes=new Map(networks.flatMap(n=>n.nodes).map(n=>[n.id,n])),all=networks.flatMap(n=>n.segments);
const fresh=[roadsR10,roadsR01R10,roadsR02R10,roadsR03R10,roadsR04R10,roadsR05R10,roadsR06R10,roadsR07R10,roadsR08R10,roadsR09R10],other=n=>({nodes:n.nodes,segments:n.segments,routes:[]});
function adjacency(ns,ss){const adj=new Map([...ns.keys()].map(id=>[id,new Set()]));for(const s of ss){assert.ok(ns.has(s.from)&&ns.has(s.to)&&s.from!==s.to);adj.get(s.from).add(s.to);adj.get(s.to).add(s.from);}return adj;}
test('R10 : corpus, catégories, ancrages',()=>{
 assert.deepEqual(['M','V','P'].map(c=>destinations.filter(d=>d.category===c).length),[7,12,8]);
 for(const d of destinations){const n=nodes.get(d.id);assert.equal(n.kind,'destination');assert.equal(n.x,d.x);assert.equal(n.y,d.y);}
 assert.equal(nodes.size,42);assert.equal(roadsR10.segments.length,53);
 assert.deepEqual(roadsR10.report.counts,{RP:11,RS:29,CH:10,'LM-L':3,'LM-M':0});
});
test('R10 : audit géométrique indépendant',()=>{
 for(const s of fresh.flatMap(n=>n.segments)){const old=territories;try{territories=new Set(pilot.regions.filter(r=>s.regionIds.includes(r.regionId)).flatMap(r=>r.territoryIds));assert.equal(s.bidirectional,true);auditSegment(allNodes.get(s.from),allNodes.get(s.to),s.category.startsWith('LM-'));}finally{territories=old;}}
});
test('R10 : connexité interne et cumulée, identifiants uniques',()=>{
 for(const [ns,ss] of [[nodes,roadsR10.segments],[allNodes,all]]){assert.equal(new Set(ss.map(s=>s.id)).size,ss.length);const adj=adjacency(ns,ss),seen=new Set(),todo=[ns.keys().next().value];while(todo.length){const id=todo.pop();if(seen.has(id))continue;seen.add(id);todo.push(...adj.get(id));}assert.equal(seen.size,ns.size);}
 assert.equal(allNodes.size,516);assert.equal(all.length,666);assert.equal([...allNodes.values()].filter(n=>n.kind==='destination').length,325);
});
test('R10 : intersections terrestres consolidées',()=>{
 const land=all.filter(s=>!s.category.startsWith('LM-'));
 for(const s of fresh.flatMap(n=>n.segments).filter(s=>!s.category.startsWith('LM-')))for(const t of land){if(s.id===t.id)continue;const a=allNodes.get(s.from),b=allNodes.get(s.to),c=allNodes.get(t.from),d=allNodes.get(t.to),ts=cuts(a,b,c,d),us=cuts(c,d,a,b);assert.ok(!ts.some(x=>x>eps&&x<1-eps)&&!us.some(x=>x>eps&&x<1-eps));if(ts.length&&us.length)assert.ok([s.from,s.to].some(id=>id===t.from||id===t.to));}
});
test('R10 : reproductibilité des dix nouveaux référentiels',()=>{
 const old=[roadsR01,roadsR02,roadsR03,roadsR04,roadsR05,roadsR06,roadsR07,roadsR08,roadsR09],prior=networks.slice(0,46).filter(n=>n.regionIds),e=generateRegion(pilot,'R10'),links=[];
 assert.deepEqual(e,roadsR10);
 for(const n of old)links.push(generateRegionalLinks(pilot,n,e,[...old.filter(x=>x!==n).map(other),...prior,...links]));
 assert.deepEqual(links,fresh.slice(1));
 const ratios=e.report.ratios;assert.ok(ratios.RP.max<=1.15&&ratios.RS.max<=1.25&&ratios.CH.max<=1.4);
});
test('R10 : deux raccordements et contrôle des degrés',()=>{
 assert.ok([roadsR01R10,roadsR02R10,roadsR03R10,roadsR04R10,roadsR05R10,roadsR06R10,roadsR07R10,roadsR08R10].every(n=>n.routes.length===0));
 const m=roadsR09R10;assert.equal(m.routes.length,2);assert.equal(m.nodes.length,2);assert.equal(m.segments.length,4);
 for(const route of m.routes){const parts=m.segments.filter(s=>s.routeId===route.id);assert.equal(parts.length,2);assert.ok(parts.every(s=>s.category===route.category));assert.ok(Math.abs(parts.reduce((v,s)=>v+s.lengthBB,0)-route.lengthBB)<eps);}
 const adj=adjacency(allNodes,all),out=pilot.destinations.filter(d=>allNodes.has(d.id)).filter(d=>adj.get(d.id).size<({M:3,V:2,P:1})[d.category]||adj.get(d.id).size>({M:6,V:4,P:2})[d.category]);assert.deepEqual(out.map(d=>d.americanName),['Los Angeles','Tallahassee','Jacksonville','Tampa','Dover','Boston','Buffalo','Spokane','Bellingham','Eugene','San Luis Obispo','Toledo','Fort Myers','Key West','Vero Beach']);
 assert.equal(adj.get('BB-D0236').size,4);assert.equal(adj.get('BB-D0303').size,5);
});
test('R10 : visibilité progressive, monde sans doublon et exclusion région inconnue',()=>{
 const world=roadSegmentsForView({kind:'world'});assert.equal(new Set(world.map(s=>s.id)).size,world.length);assert.ok(world.length>=all.filter(s=>['RP','LM-M'].includes(s.category)).length);
 const v={kind:'region',regionId:'R10'};assert.ok(roadSegmentsForView(v,true,1).length>0);assert.ok(roadSegmentsForView(v,true,2.2).length>roadSegmentsForView(v,true,1).length);assert.ok(roadSegmentsForView(v,true,2.2).every(s=>s.regionIds.includes('R10')));assert.equal(roadSegmentsForView(v,false).length,0);assert.equal(roadSegmentsForView({kind:'region',regionId:'R99'}).length,0);
});
