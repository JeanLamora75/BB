export function generateRegion(pilot, regionId) {
  if (!['R01','R02','R03','R04','R05','R06','R07','R08','R09','R10','R11','R12'].includes(regionId)) throw Error('Région non autorisée dans ce spike');
  const EPS=1e-7, region=pilot.regions.find(r=>r.regionId===regionId), ids=new Set(region.territoryIds);
  const destinations=pilot.destinations.filter(d=>ids.has(d.territoryId)).sort((a,b)=>a.id.localeCompare(b.id));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const cross=(a,b)=>a.x*b.y-a.y*b.x, sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
  const key=p=>`${p.x.toFixed(7)},${p.y.toFixed(7)}`;
  const box=points=>({minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))});
  const inBox=(p,b)=>p.x>=b.minX-EPS&&p.x<=b.maxX+EPS&&p.y>=b.minY-EPS&&p.y<=b.maxY+EPS;
  const polygons=pilot.surfaces.map(s=>({...s,b:box(s.rings.flat())}));
  const regional=polygons.filter(s=>ids.has(s.territoryId));
  const bounds=box(regional.flatMap(s=>s.rings.flat()));
  const relevant=polygons.filter(s=>s.b.maxX>=bounds.minX-150&&s.b.minX<=bounds.maxX+150&&s.b.maxY>=bounds.minY-150&&s.b.minY<=bounds.maxY+150);
  function polygonContains(p,s) {
    if(!inBox(p,s.b))return false;
    let inside=false;
    for(const ring of s.rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[j],b=ring[i],u=sub(b,a),v=sub(p,a);
      if(Math.abs(cross(u,v))<=EPS*Math.max(1,dist(a,b))&&inBox(p,{minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minY:Math.min(a.y,b.y),maxY:Math.max(a.y,b.y)}))return true;
      if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
    }return inside;
  }
  const land=p=>regional.some(s=>polygonContains(p,s)), anyLand=p=>relevant.some(s=>polygonContains(p,s));
  const edges=[], bins=new Map(), cell=20, bucket=(x,y)=>`${x}:${y}`;
  function binRange(a,b,fn){for(let x=Math.floor(Math.min(a.x,b.x)/cell);x<=Math.floor(Math.max(a.x,b.x)/cell);x++)for(let y=Math.floor(Math.min(a.y,b.y)/cell);y<=Math.floor(Math.max(a.y,b.y)/cell);y++)fn(bucket(x,y));}
  for(const s of relevant)for(const ring of s.rings)for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(dist(a,b)<EPS)continue;const n=edges.push([a,b])-1;binRange(a,b,k=>{if(!bins.has(k))bins.set(k,[]);bins.get(k).push(n);});}
  function intersections(a,b,c,d){
    const u=sub(b,a),v=sub(d,c),w=sub(c,a),den=cross(u,v);
    if(Math.abs(den)>EPS){const t=cross(w,v)/den,h=cross(w,u)/den;return t>=-EPS&&t<=1+EPS&&h>=-EPS&&h<=1+EPS?[Math.max(0,Math.min(1,t))]:[];}
    if(Math.abs(cross(w,u))>EPS*Math.max(1,dist(a,b)))return [];
    const norm=u.x*u.x+u.y*u.y;if(norm<EPS*EPS)return [];
    return [c,d].map(p=>{const z=sub(p,a);return (z.x*u.x+z.y*u.y)/norm;}).filter(t=>t>=-EPS&&t<=1+EPS).map(t=>Math.max(0,Math.min(1,t)));
  }
  function valid(a,b,sea=false){
    if(dist(a,b)<EPS)return false;
    if(!land(a)||!land(b))return false;
    const es=new Set();binRange(a,b,k=>{for(const n of bins.get(k)||[])es.add(n);});
    const ts=[0,1];for(const n of es)ts.push(...intersections(a,b,...edges[n]));ts.sort((x,y)=>x-y);
    for(let i=1;i<ts.length;i++)if(ts[i]-ts[i-1]>EPS){
      const p=lerp(a,b,(ts[i]+ts[i-1])/2);
      if(sea?anyLand(p):!land(p))return false;
    }return true;
  }
  if(destinations.length!==({R01:28,R02:33,R03:20,R04:40,R05:40,R06:45,R07:35,R08:36,R09:21,R10:27,R11:10,R12:5})[regionId]||destinations.some(d=>!land(d)))throw Error(`Corpus ${regionId} incompatible ou destination hors terre`);
  const vertices=[], vertexIndex=new Map();
  function add(p){const k=key(p);if(!vertexIndex.has(k)){vertexIndex.set(k,vertices.length);vertices.push({x:p.x,y:p.y});}return vertexIndex.get(k);}
  const destVertices=destinations.map(add);
  for(const s of regional)for(const ring of s.rings)for(const p of ring)add(p);
  const adj=vertices.map(()=>[]);
  function link(i,j){const a=vertices[i],b=vertices[j];if(valid(a,b)){const w=dist(a,b);adj[i].push([j,w]);adj[j].push([i,w]);}}
  for(let i=0;i<vertices.length;i++)for(let j=i+1;j<vertices.length;j++){
    if(i<destinations.length&&j<destinations.length||dist(vertices[i],vertices[j])<=45)link(i,j);
  }
  // Polygon sides longer than the local visibility radius are also legal graph candidates.
  for(const s of regional)for(const ring of s.rings)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];if(dist(a,b)>45)link(vertexIndex.get(key(a)),vertexIndex.get(key(b)));
  }
  function shortest(source){
    const n=vertices.length, d=Array(n).fill(Infinity),prev=Array(n).fill(-1),done=new Uint8Array(n);d[source]=0;
    for(let step=0;step<n;step++){
      let i=-1;for(let j=0;j<n;j++)if(!done[j]&&(i<0||d[j]<d[i]))i=j;
      if(i<0||!Number.isFinite(d[i]))break;done[i]=1;
      for(const [j,w] of adj[i])if(d[i]+w<d[j]-EPS){d[j]=d[i]+w;prev[j]=i;}
    }return {d,prev};
  }
  const paths=destVertices.map(shortest);
  function trace(i,j){const {d,prev}=paths[i];if(!Number.isFinite(d[j]))return null;const p=[];for(let k=j;k>=0;k=prev[k]){p.push(vertices[k]);if(k===destVertices[i])return p.reverse();}throw Error("Chemin incomplet");}
  const length=p=>p.slice(1).reduce((s,b,i)=>s+dist(p[i],b),0);
  const protectedKeys=new Set(destinations.map(key));
  function simplify(p){
    const out=[p[0]];let i=0;
    while(i<p.length-1){let j=p.length-1;const stop=p.findIndex((v,k)=>k>i&&protectedKeys.has(key(v)));if(stop>=0)j=stop;while(j>i+1&&!valid(p[i],p[j]))j--;out.push(p[j]);i=j;}return out;
  }
  function smooth(p){
    const out=[p[0]], smoothing={attempted:0,accepted:0};
    for(let i=1;i<p.length-1;i++){
      const a=lerp(p[i],p[i-1],0.15),b=lerp(p[i],p[i+1],0.15);
      if(!protectedKeys.has(key(p[i])))smoothing.attempted++;
      if(!protectedKeys.has(key(p[i]))&&valid(out[out.length-1],a)&&valid(a,b)&&valid(b,p[i+1])){out.push(a,b);smoothing.accepted++;}else out.push(p[i]);
    }out.push(p[p.length-1]);return {points:out,smoothing};
  }
  const road=(i,j)=>{const p=trace(i,destVertices[j]);if(!p)return null;const {points,smoothing}=smooth(simplify(p));return {i,j,points,smoothing,length:length(points),ratio:length(points)/dist(points[0],points[points.length-1])};};
  const candidates=[];for(let i=0;i<destinations.length;i++)for(let j=i+1;j<destinations.length;j++){const v=road(i,j);if(v)candidates.push(v);}
  candidates.sort((a,b)=>a.length-b.length||a.i-b.i||a.j-b.j);
  const category=i=>destinations[i].category, limits={RP:1.15,RS:1.25,CH:1.40};
  const min=i=>({M:3,V:2,P:1})[category(i)], max=i=>({M:6,V:4,P:2})[category(i)];
  const chosen=[], used=new Set(), degree=destinations.map(()=>0), parents=destinations.map((_,i)=>i);
  function root(i){while(parents[i]!==i)i=parents[i];return i;}
  function join(i,j){parents[root(i)]=root(j);}
  function choose(c,type,reason){const k=`${Math.min(c.i,c.j)}:${Math.max(c.i,c.j)}`;if(used.has(k))return false;used.add(k);chosen.push({...c,type,reason});degree[c.i]++;degree[c.j]++;join(c.i,c.j);return true;}
  const rp=candidates.filter(c=>category(c.i)==="M"&&category(c.j)==="M");
  for(const c of rp)if(root(c.i)!==root(c.j)&&c.ratio<=limits.RP)choose(c,"RP","axe");
  for(const c of rp)if(root(c.i)!==root(c.j))choose(c,"RP","continuité prioritaire");
  const rs=candidates.filter(c=>category(c.i)!=="P"&&category(c.j)!=="P"&&!(category(c.i)==="M"&&category(c.j)==="M"));
  for(const c of rs)if(root(c.i)!==root(c.j)&&c.ratio<=limits.RS)choose(c,"RS","maillage");
  for(const c of rs)if(root(c.i)!==root(c.j))choose(c,"RS","continuité prioritaire");
  for(const c of rs)if(c.ratio<=limits.RS&&(degree[c.i]<min(c.i)||degree[c.j]<min(c.j))&&degree[c.i]<max(c.i)&&degree[c.j]<max(c.j))choose(c,"RS","degré cible");
  const ch=candidates.filter(c=>category(c.i)==="P"||category(c.j)==="P");
  for(const c of ch)if(root(c.i)!==root(c.j)&&c.ratio<=limits.CH)choose(c,"CH","desserte");
  for(const c of ch)if(root(c.i)!==root(c.j))choose(c,"CH","continuité prioritaire");
  for(const c of ch)if(c.ratio<=limits.CH&&(degree[c.i]<min(c.i)||degree[c.j]<min(c.j))&&degree[c.i]<max(c.i)&&degree[c.j]<max(c.j))choose(c,"CH","degré cible");
  const marinePairs=regionId==="R01"?[["Seattle","Bellingham"],["Bakersfield","San Diego"],["Los Angeles","Santa Barbara"],["San Diego","Santa Barbara"],["Eugene","Astoria"],["Bakersfield","San Luis Obispo"]]:[];
  const portSet=new Set(), marine=[], rejected=[];
  function crossing(i,j){
    const options=k=>vertices.map((p,v)=>({v,d:paths[k].d[v]})).filter(x=>x.v>=destinations.length&&Number.isFinite(x.d)).sort((a,b)=>a.d-b.d||a.v-b.v);
    const aa=options(i),bb=options(j);let best=null;
    // Search nearby coast first; a full search is only necessary for disconnected endpoints without a candidate.
    for(const cap of [60,Infinity]){
      for(const a of aa.slice(0,cap))for(const b of bb.slice(0,cap)){
        const w=dist(vertices[a.v],vertices[b.v]),score=a.d+b.d+w;
        if(w<0.5||best&&score>=best.score-EPS)continue;
        if(valid(vertices[a.v],vertices[b.v],true))best={a:a.v,b:b.v,score,w};
      }if(best)break;
    }if(!best)return null;
    const {a,b,w}=best, pa=vertices[a],pb=vertices[b];portSet.add(key(pa));portSet.add(key(pb));protectedKeys.add(key(pa));protectedKeys.add(key(pb));
    const type="LM-L";
    const points=[pa,pb];marine.push({i,j,type,points,length:w,ratio:1,reason:"traversée"});
    for(const [k,v] of [[i,a],[j,b]]){const {points:p,smoothing}=smooth(simplify(trace(k,v)));if(p.length>1)chosen.push({i:k,j:null,points:p,smoothing,type:category(k)==="P"?"CH":"RS",length:length(p),ratio:length(p)/dist(p[0],p[p.length-1]),reason:"accès port"});}
    join(i,j);degree[i]++;degree[j]++;return true;
  }
  for(const [a,b] of marinePairs){const i=destinations.findIndex(d=>d.americanName===a),j=destinations.findIndex(d=>d.americanName===b);if(!crossing(i,j))rejected.push([a,b]);}
  const pairs=[];for(let i=0;i<destinations.length;i++)for(let j=i+1;j<destinations.length;j++)pairs.push({i,j,d:dist(destinations[i],destinations[j])});
  pairs.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j);
  for(const {i,j} of pairs)if(root(i)!==root(j))crossing(i,j);
  if(destinations.some((_,i)=>root(i)!==root(0)))throw Error("Réseau de destinations non connexe");
  // Split all intersecting land segments, including collinear overlaps and destinations on a segment.
  const rank={RP:3,RS:2,CH:1,"LM-M":2,"LM-L":1};
  const raw=[];for(const c of [...chosen,...marine])for(let i=1;i<c.points.length;i++)raw.push({a:c.points[i-1],b:c.points[i],type:c.type,ts:[0,1]});
  const sea=t=>t.startsWith("LM-");
  for(let i=0;i<raw.length;i++)for(let j=i+1;j<raw.length;j++){
    const a=raw[i],b=raw[j];if(sea(a.type)||sea(b.type))continue;
    a.ts.push(...intersections(a.a,a.b,b.a,b.b));b.ts.push(...intersections(b.a,b.b,a.a,a.b));
  }
  for(const r of raw)if(!sea(r.type))for(const d of destinations){
    const u=sub(r.b,r.a),v=sub(d,r.a);if(Math.abs(cross(u,v))>EPS*Math.max(1,dist(r.a,r.b)))continue;const t=(u.x*v.x+u.y*v.y)/(u.x*u.x+u.y*u.y);if(t>EPS&&t<1-EPS)r.ts.push(t);
  }
  const nodes=new Map(), segments=new Map(), destByKey=new Map(destinations.map(d=>[key(d),d]));
  function node(p){const k=key(p),d=destByKey.get(k),id=d?.id??`${regionId}-N:${k}`;if(!nodes.has(id))nodes.set(id,{id,x:p.x,y:p.y,kind:d?"destination":portSet.has(k)?"port":"shape",origin:"auto",protected:false});return nodes.get(id);}
  for(const r of raw){
    r.ts.sort((a,b)=>a-b);
    for(let i=1;i<r.ts.length;i++){
      if(r.ts[i]-r.ts[i-1]<=EPS)continue;const a=node(lerp(r.a,r.b,r.ts[i-1])),b=node(lerp(r.a,r.b,r.ts[i]));if(a.id===b.id)continue;
      const ends=[a.id,b.id].sort(),id=`${regionId}-${sea(r.type)?"M":"T"}:${ends.join("/")}`,old=segments.get(id);
      if(!old||rank[r.type]>rank[old.category])segments.set(id,{id,from:ends[0],to:ends[1],category:r.type,bidirectional:true,lengthBB:dist(nodes.get(ends[0]),nodes.get(ends[1])),regionIds:[regionId],origin:"auto",version:1,protected:false});
    }
  }
  const neighbours=new Map([...nodes.keys()].map(k=>[k,new Set()]));
  for(const s of segments.values()){neighbours.get(s.from).add(s.to);neighbours.get(s.to).add(s.from);if(!valid(nodes.get(s.from),nodes.get(s.to),sea(s.category)))throw Error(`Segment invalide ${s.id}`);}
  for(const n of nodes.values())if(n.kind==="shape"&&neighbours.get(n.id).size>=3)n.kind="junction";
  const seen=new Set(),todo=[destinations[0].id];while(todo.length){const n=todo.pop();if(seen.has(n))continue;seen.add(n);for(const v of neighbours.get(n)||[])todo.push(v);}
  if(seen.size!==nodes.size||destinations.some(d=>!seen.has(d.id)))throw Error("Consolidation non connexe");
  const counts=Object.fromEntries(["RP","RS","CH","LM-L","LM-M"].map(t=>[t,[...segments.values()].filter(s=>s.category===t).length]));
  const degrees=destinations.map(d=>({id:d.id,name:d.americanName,category:d.category,degree:neighbours.get(d.id).size}));
  // Identify shared regional boundary candidates only; never create external edges.
  const regionFor=new Map(pilot.regions.flatMap(r=>r.territoryIds.map(t=>[t,r.regionId])));
  const passages=new Map();
  for(const a of regional)for(const b of polygons){
    if(ids.has(b.territoryId)||!regionFor.has(b.territoryId)||a.b.maxX<b.b.minX-EPS||b.b.maxX<a.b.minX-EPS||a.b.maxY<b.b.minY-EPS||b.b.maxY<a.b.minY-EPS)continue;
    for(const ra of a.rings)for(const rb of b.rings)for(let i=0;i<ra.length;i++)for(let j=0;j<rb.length;j++){
      const p=ra[i],q=ra[(i+1)%ra.length],c=rb[j],d=rb[(j+1)%rb.length],u=sub(q,p),v=sub(d,c),norm=u.x*u.x+u.y*u.y;
      if(norm<EPS*EPS||Math.abs(cross(u,v))>EPS*Math.max(1,Math.sqrt(norm))||Math.abs(cross(u,sub(c,p)))>EPS*Math.max(1,Math.sqrt(norm)))continue;
      const project=x=>{const z=sub(x,p);return (z.x*u.x+z.y*u.y)/norm;}, t0=project(c),t1=project(d);
      const lo=Math.max(0,Math.min(t0,t1)),hi=Math.min(1,Math.max(t0,t1)),shared=(hi-lo)*Math.sqrt(norm);
      if(shared<=EPS)continue;
      const point=lerp(p,q,(hi+lo)/2),near=destinations.filter(x=>x.territoryId===a.territoryId).sort((x,y)=>dist(x,point)-dist(y,point)||x.id.localeCompare(y.id))[0];
      if(!near)continue;
      const id=a.territoryId+"/"+b.territoryId, candidate={id,fromTerritoryId:a.territoryId,toTerritoryId:b.territoryId,toRegionId:regionFor.get(b.territoryId),x:point.x,y:point.y,sharedBoundaryLengthBB:shared,nearestDestinationId:near.id,directDistanceBB:dist(near,point),active:false};
      const previous=passages.get(id);
      if(!previous||candidate.directDistanceBB<previous.directDistanceBB-EPS)passages.set(id,candidate);
    }
  }
  const interregionalCandidates=[...passages.values()].sort((a,b)=>a.id.localeCompare(b.id));
  const ratios=Object.fromEntries(["RP","RS","CH"].map(t=>{const rs=chosen.filter(c=>c.type===t);return [t,{count:rs.length,min:rs.length?Math.min(...rs.map(c=>c.ratio)):null,max:rs.length?Math.max(...rs.map(c=>c.ratio)):null}];}));
  const smoothing=chosen.reduce((acc,c)=>({attempted:acc.attempted+c.smoothing.attempted,accepted:acc.accepted+c.smoothing.accepted}),{attempted:0,accepted:0});
  return {schema:1,generatorVersion:1,protectedExclusions:[],regionId,source:"a8efb747d7aa7751bfdcca2298045280b4a53a1a",nodes:[...nodes.values()].sort((a,b)=>a.id.localeCompare(b.id)),segments:[...segments.values()].sort((a,b)=>a.id.localeCompare(b.id)),report:{ratios,smoothing,interregionalCandidates,destinations:destinations.length,landCandidates:chosen.filter(c=>c.j!==null).length,portApproaches:chosen.filter(c=>c.j===null).length,seaCrossings:marine.map(c=>({from:destinations[c.i].americanName,to:destinations[c.j].americanName,category:c.type,length:c.length})),rejected,counts,ports:[...nodes.values()].filter(n=>n.kind==="port").length,junctions:[...nodes.values()].filter(n=>n.kind==="junction").length,degrees,sinuosity:chosen.filter(c=>c.ratio>limits[c.type]+EPS).map(c=>({from:destinations[c.i].americanName,to:c.j===null?"port":destinations[c.j].americanName,category:c.type,ratio:c.ratio,reason:c.reason})),connected:true,invalidSegments:0}};
}

export function hasProtectedCorrections(network) {
  return (network.protectedExclusions?.length ?? 0) > 0 ||
    [...network.nodes, ...network.segments].some(item => item.protected === true || item.origin === 'manual');
}

export const generateR01 = pilot => generateRegion(pilot, 'R01');
export const generateR02 = pilot => generateRegion(pilot, 'R02');

export const generateR03 = pilot => generateRegion(pilot, 'R03');

export const generateR04 = pilot => generateRegion(pilot, 'R04');

export const generateR05 = pilot => generateRegion(pilot, 'R05');

export const generateR06 = pilot => generateRegion(pilot, 'R06');

export const generateR07 = pilot => generateRegion(pilot, 'R07');

export const generateR08 = pilot => generateRegion(pilot, 'R08');

export const generateR09 = pilot => generateRegion(pilot, 'R09');

export const generateR10 = pilot => generateRegion(pilot, 'R10');

export const generateR11 = pilot => generateRegion(pilot, 'R11');

export const generateR12 = pilot => generateRegion(pilot, 'R12');
