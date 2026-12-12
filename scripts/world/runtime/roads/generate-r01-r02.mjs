export function generateRegionalLinks(pilot, r1, r2, preserved = []) {
const pair=[r1.regionId,r2.regionId];
if(!['R01-R02','R01-R03','R02-R03','R01-R04','R02-R04','R03-R04','R01-R05','R02-R05','R03-R05','R04-R05','R01-R06','R02-R06','R03-R06','R04-R06','R05-R06','R01-R07','R02-R07','R03-R07','R04-R07','R05-R07','R06-R07','R01-R08','R02-R08','R03-R08','R04-R08','R05-R08','R06-R08','R07-R08','R01-R09','R02-R09','R03-R09','R04-R09','R05-R09','R06-R09','R07-R09','R08-R09','R01-R10','R02-R10','R03-R10','R04-R10','R05-R10','R06-R10','R07-R10','R08-R10','R09-R10'].includes(pair.join('-')))throw Error('Paire non autorisée');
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

return (function build(pilot,r1,r2){
const ids=pair.map(id=>pilot.regions.find(r=>r.regionId===id)), sides=ids.map(r=>new Set(r.territoryIds));
const ds=new Map(pilot.destinations.map(d=>[d.id,d])), ns=new Map([...r1.nodes,...r2.nodes,...preserved.flatMap(n=>n.nodes)].map(n=>[n.id,n]));
const existing=[...r1.segments,...r2.segments,...preserved.flatMap(n=>n.segments)].filter(s=>!s.category.startsWith("LM-"));
const land=polygons.filter(p=>sides.some(s=>s.has(p.territoryId)));
const candidates=[];
function clashes(a,b,c,d,shared){
 const u=cuts(a,b,c,d),v=cuts(c,d,a,b);
 return u.some(x=>x>eps&&x<1-eps)||v.some(x=>x>eps&&x<1-eps)||(u.length&&v.length&&!shared);
}
for(const a of r1.nodes.filter(n=>n.kind==="destination"))for(const b of r2.nodes.filter(n=>n.kind==="destination")){
 const distance=Math.hypot(a.x-b.x,a.y-b.y);if(distance>150)continue;
 const category=ds.get(a.id).category==="M"&&ds.get(b.id).category==="M"?"RP":ds.get(a.id).category==="P"||ds.get(b.id).category==="P"?"CH":"RS";
 const relevant=land.filter(s=>s.maxX>=Math.min(a.x,b.x)-eps&&s.minX<=Math.max(a.x,b.x)+eps&&s.maxY>=Math.min(a.y,b.y)-eps&&s.minY<=Math.max(a.y,b.y)+eps);
 const ts=[0,1];for(const s of relevant)for(const ring of s.rings)for(let i=0;i<ring.length;i++)ts.push(...cuts(a,b,ring[i],ring[(i+1)%ring.length]));
 ts.sort((x,y)=>x-y);let last=0,border=null,ok=true;
 for(let i=1;i<ts.length;i++){if(ts[i]-ts[i-1]<1e-8)continue;const p=at(a,b,(ts[i]+ts[i-1])/2);const side=sides.findIndex(set=>relevant.some(s=>set.has(s.territoryId)&&contains(p,s)));if(side<0||side<last){ok=false;break;}if(side===1&&last===0){border=at(a,b,ts[i-1]);last=1;}}
 if(!ok||!border||!sides.every(set=>relevant.some(s=>set.has(s.territoryId)&&contains(border,s))))continue;
 if(existing.some(s=>clashes(a,b,ns.get(s.from),ns.get(s.to),[s.from,s.to].some(id=>id===a.id||id===b.id))))continue;
 candidates.push({a:a.id,b:b.id,from:ds.get(a.id).americanName,to:ds.get(b.id).americanName,category,distance,border,territories:[ds.get(a.id).territoryId,ds.get(b.id).territoryId]});
}
candidates.sort((a,b)=>a.distance-b.distance||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));
const selected=[], degree=new Map([...r1.report.degrees,...r2.report.degrees].map(d=>[d.id,d.degree]));
for(const network of preserved)for(const route of network.routes??[])for(const id of [route.from,route.to])if(degree.has(id))degree.set(id,degree.get(id)+1);
const cap={M:6,V:4,P:2};
for(const [type,quota] of [["RP",1],["RS",2],["CH",1]])for(const c of candidates.filter(c=>c.category===type)){
 if(selected.filter(s=>s.category===type).length>=quota)break;
 if([c.a,c.b].some(id=>degree.get(id)>=cap[ds.get(id).category]))continue;
 if(selected.some(s=>clashes(ns.get(c.a),ns.get(c.b),ns.get(s.a),ns.get(s.b),[s.a,s.b].some(id=>id===c.a||id===c.b))))continue;
 selected.push(c);for(const id of [c.a,c.b])degree.set(id,degree.get(id)+1);
}
if(!selected.length && pair.join("-")==="R01-R02")throw Error("Aucun raccordement R01/R02 valide");
const nodes=[],segments=[],routes=[];
for(const c of selected){
 const id=`${pair.join("-")}:${c.a}/${c.b}`,mid={id:`${id}:boundary`,...c.border,kind:"boundary",origin:"auto",protected:false};
 nodes.push(mid);routes.push({id,from:c.a,to:c.b,category:c.category,lengthBB:c.distance,bidirectional:true,regionIds:pair,origin:"auto",protected:false});
 for(const [a,b,region] of [[ns.get(c.a),mid,pair[0]],[mid,ns.get(c.b),pair[1]]])segments.push({id:`${id}:${region}`,routeId:id,from:a.id,to:b.id,category:c.category,bidirectional:true,lengthBB:Math.hypot(a.x-b.x,a.y-b.y),regionIds:[region],origin:"auto",version:1,protected:false});
}
return {schema:1,generatorVersion:1,protectedExclusions:[],regionIds:pair,source:r1.source,nodes,segments,routes,report:{candidateCount:candidates.length,selected:selected.map(({from,to,category,distance,territories})=>({from,to,category,distance,territories})),degrees:[...r1.report.degrees,...r2.report.degrees].map(d=>({...d,degree:degree.get(d.id)}))}};
})(pilot,r1,r2);
}

export function generateR01R02(pilot,r1,r2){return generateRegionalLinks(pilot,r1,r2);}
