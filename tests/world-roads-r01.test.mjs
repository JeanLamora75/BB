import test from 'node:test';
import assert from 'node:assert/strict';
import { pilot } from '../data/world/geography/pilot.mjs';
import { roadsR01 } from '../data/world/networks/legacy/R01.mjs';
import { generateR01, hasProtectedCorrections } from '../scripts/world/runtime/roads/generate-r01.mjs';
import { roadSegmentsForView, renderRoadLayer } from '../dist/world/presentation/road-layer.mjs';

const nodes = new Map(roadsR01.nodes.map(n => [n.id,n]));
const region = pilot.regions.find(r => r.regionId === 'R01');
const territories = new Set(region.territoryIds);
const destinations = pilot.destinations.filter(d => territories.has(d.territoryId));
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
test('R01 : corpus et identité des destinations inchangés', () => {
  assert.equal(roadsR01.schema,1);
  assert.equal(roadsR01.regionId,'R01');
  assert.equal(roadsR01.source,'a8efb747d7aa7751bfdcca2298045280b4a53a1a');
  assert.deepEqual(['M','V','P'].map(c=>destinations.filter(d=>d.category===c).length),[4,18,6]);
  assert.equal(roadsR01.nodes.filter(n=>n.kind==='destination').length,28);
  assert.equal(nodes.size,roadsR01.nodes.length);
  for(const d of destinations){const n=nodes.get(d.id);assert.equal(n.kind,'destination');assert.equal(n.x,d.x);assert.equal(n.y,d.y);}
});
test('R01 : catégories, unicité, bidirectionnalité et connexité du graphe', () => {
  const adjacency=new Map([...nodes.keys()].map(id=>[id,new Set()]));
  const keys=new Set(), ids=new Set(), categories=new Set();
  for(const s of roadsR01.segments){
    assert.ok(nodes.has(s.from)&&nodes.has(s.to)&&s.from!==s.to);
    assert.equal(s.bidirectional,true);
    assert.ok(typeof s.protected==='boolean');
    assert.equal(s.origin,'auto');assert.equal(s.version,1);assert.deepEqual(s.regionIds,['R01']);
    const a=nodes.get(s.from),b=nodes.get(s.to);
    assert.ok(Math.abs(s.lengthBB-Math.hypot(a.x-b.x,a.y-b.y))<eps);
    assert.ok(!ids.has(s.id));ids.add(s.id);
    const pair=[s.from,s.to].sort().join('/');
    const key=(s.category.startsWith('LM-')?'M:':'T:')+pair;
    assert.ok(!keys.has(key));keys.add(key);
    categories.add(s.category);adjacency.get(s.from).add(s.to);adjacency.get(s.to).add(s.from);
    if(s.category.startsWith('LM-')){assert.equal(nodes.get(s.from).kind,'port');assert.equal(nodes.get(s.to).kind,'port');}
  }
  assert.deepEqual([...categories].sort(),['CH','LM-L','RP','RS']);
  assert.equal(roadsR01.segments.filter(s=>s.category==='LM-L').length,6);
  assert.equal(roadsR01.segments.filter(s=>s.category==='LM-M').length,0);
  const reached=new Set(), pending=[destinations[0].id];
  while(pending.length){const id=pending.pop();if(reached.has(id))continue;reached.add(id);pending.push(...adjacency.get(id));}
  assert.equal(reached.size,nodes.size);
  for(const n of nodes.values()){
    const incident=roadsR01.segments.filter(s=>s.from===n.id||s.to===n.id);
    if(n.kind==='port')assert.ok(incident.some(s=>s.category.startsWith('LM-'))&&incident.some(s=>!s.category.startsWith('LM-')));
    if(n.kind==='junction')assert.ok(adjacency.get(n.id).size>=3);
  }
  for(const d of roadsR01.report.degrees)assert.equal(adjacency.get(d.id).size,d.degree);
});
test('R01 : contrôle géométrique indépendant de chaque segment consolidé', () => {
  for(const s of roadsR01.segments) auditSegment(nodes.get(s.from),nodes.get(s.to),s.category.startsWith('LM-'));
});
test('R01 : intersections terrestres divisées et tronçons communs mutualisés', () => {
  const land=roadsR01.segments.filter(s=>!s.category.startsWith('LM-'));
  for(let i=0;i<land.length;i++)for(let j=i+1;j<land.length;j++){
    const s=land[i],t=land[j],a=nodes.get(s.from),b=nodes.get(s.to),c=nodes.get(t.from),d=nodes.get(t.to);
    const ts=cuts(a,b,c,d), us=cuts(c,d,a,b);
    assert.ok(!ts.some(x=>x>eps&&x<1-eps)&&!us.some(x=>x>eps&&x<1-eps),'Intersection ou recouvrement non divisé');
    if(ts.length&&us.length)assert.ok([s.from,s.to].some(id=>id===t.from||id===t.to),'Carrefour non mutualisé');
  }
});
test('R01 : recalcul déterministe exact depuis le corpus', () => {
  assert.deepEqual(generateR01(pilot),roadsR01);
});
test('R01 : filtrage des trois vues, masquage et exclusion des régions non générées', () => {
  const cats=(view,enabled=true,zoom=1,previous=null)=>[...new Set(roadSegmentsForView(view,enabled,zoom,previous).map(s=>s.category))].sort();
  assert.deepEqual(cats({kind:'world'}),['LM-M','RP']);
  assert.deepEqual(cats({kind:'region',regionId:'R01'}),['LM-L','LM-M','RP','RS']);
  assert.deepEqual(cats({kind:'region',regionId:'R01'},true,2.2),['CH','LM-L','LM-M','RP','RS']);
  assert.deepEqual(cats({kind:'region',regionId:'R01'},true,2,'local'),['CH','LM-L','LM-M','RP','RS']);
  assert.deepEqual(cats({kind:'region',regionId:'R01'},true,1.7,'local'),['LM-L','LM-M','RP','RS']);
  for(const kind of ['destination','challenge']) assert.deepEqual(cats({kind,regionId:'R01'}),['CH','LM-L','LM-M','RP','RS']);
  for(const kind of ['region','destination','challenge']) assert.deepEqual(cats({kind,regionId:'R99'}),[]);
  assert.deepEqual(cats({kind:'world'},false),[]);
});
test('R01 : SVG sans interception, proportions et mise à jour de la caméra', () => {
  function element(){return {attrs:{},style:{},dataset:{},children:[],setAttribute(k,v){this.attrs[k]=v;},replaceChildren(...v){this.children=v;}};}
  const old=globalThis.document;globalThis.document={createElementNS:()=>element()};
  try{
    const group=element(),view={kind:'destination',regionId:'R01'},m={a:1,b:0,c:0,d:1,e:0,f:0};
    renderRoadLayer(group,view,m);
    assert.equal(group.children.length,roadSegmentsForView(view).length);
    assert.equal(group.attrs['aria-hidden'],'true');
    assert.equal(group.style.pointerEvents,'none');
    for(const n of group.children){assert.equal(n.style.pointerEvents,'none');assert.equal(n.attrs['pointer-events'],'none');}
    const width=c=>Number(group.children.find(n=>n.attrs['data-road-category']===c).attrs['stroke-width']);
    assert.ok(Math.abs(width('RS')/width('RP')-0.60)<eps);
    assert.ok(Math.abs(width('CH')/width('RP')-0.35)<eps);
    assert.ok(group.children.find(n=>n.attrs['data-road-category']==='CH').attrs['stroke-dasharray']);
    assert.equal(group.children[0].attrs['data-road-category'],'LM-L');
    const existing=group.children;
    renderRoadLayer(group,view,{...m,e:15,f:20});
    assert.equal(group.children,existing);
    assert.equal(group.attrs.transform,'matrix(1 0 0 1 15 20)');
    renderRoadLayer(group,view,m,false);assert.equal(group.children.length,0);
    renderRoadLayer(group,view,m,true);assert.equal(group.children.length,roadSegmentsForView(view).length);
  } finally { if(old===undefined)delete globalThis.document;else globalThis.document=old; }
});

test('R01 : exclusions, ajouts et corrections manuels protégés contre l écrasement', () => {
  assert.equal(hasProtectedCorrections(roadsR01),false);
  assert.equal(hasProtectedCorrections({...roadsR01,segments:[{...roadsR01.segments[0],protected:true}]}),true);
  assert.equal(hasProtectedCorrections({...roadsR01,nodes:[{...roadsR01.nodes[0],origin:'manual'}]}),true);
  assert.equal(hasProtectedCorrections({...roadsR01,protectedExclusions:[roadsR01.segments[0].id]}),true);
});
test('R01 : audit du lissage, de la sinuosité et des passages non activés', () => {
  const {ratios,smoothing,interregionalCandidates}=roadsR01.report;
  assert.ok(ratios.RP.max<=1.15 && ratios.RS.max<=1.25 && ratios.CH.max<=1.40);
  assert.ok(smoothing.accepted>0 && smoothing.accepted<=smoothing.attempted);
  for(const p of interregionalCandidates){
    assert.equal(p.active,false);assert.ok(territories.has(p.fromTerritoryId));assert.ok(!territories.has(p.toTerritoryId));
    assert.ok(p.toRegionId!=='R01'&&p.sharedBoundaryLengthBB>0);
    assert.ok(polygons.some(s=>s.territoryId===p.fromTerritoryId&&contains(p,s)));
    assert.ok(polygons.some(s=>s.territoryId===p.toTerritoryId&&contains(p,s)));
  }
});
