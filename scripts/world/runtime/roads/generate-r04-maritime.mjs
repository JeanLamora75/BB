export function generateR04Maritime(pilot, earlier, r04, priorLinks) {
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


const all=[...earlier,r04,...priorLinks], ns=new Map(all.flatMap(n=>n.nodes).map(n=>[n.id,n]));
const ds=new Map(pilot.destinations.map(d=>[d.id,d]));
const segments=all.flatMap(n=>n.segments).filter(s=>!s.category.startsWith('LM-'));
const degree=new Map([...ns.keys()].map(id=>[id,new Set()]));
for(const s of all.flatMap(n=>n.segments)){degree.get(s.from).add(s.to);degree.get(s.to).add(s.from);}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b)=>polygons.filter(s=>s.maxX>=Math.min(a.x,b.x)-eps&&s.minX<=Math.max(a.x,b.x)+eps&&s.maxY>=Math.min(a.y,b.y)-eps&&s.minY<=Math.max(a.y,b.y)+eps);
function valid(a,b,region,water){
 if(dist(a,b)<eps)return false;
 const relevant=near(a,b),set=new Set(region?pilot.regions.find(r=>r.regionId===region).territoryIds:[]);
 const ts=[0,1];for(const s of relevant)for(const ring of s.rings)for(let i=0;i<ring.length;i++)ts.push(...cuts(a,b,ring[i],ring[(i+1)%ring.length]));
 ts.sort((x,y)=>x-y);
 for(let i=1;i<ts.length;i++){if(ts[i]-ts[i-1]<1e-8)continue;const pt=at(a,b,(ts[i]+ts[i-1])/2);
  if(relevant.some(s=>(water||set.has(s.territoryId))&&contains(pt,s))===water)return false;
 }return true;
}
function noClash(a,b,id){
 return !segments.some(s=>{const c=ns.get(s.from),d=ns.get(s.to),u=cuts(a,b,c,d),v=cuts(c,d,a,b);return u.some(x=>x>eps&&x<1-eps)||v.some(x=>x>eps&&x<1-eps)||(u.length&&v.length&&![s.from,s.to].includes(id));});
}
const coast=(n)=>{
 const set=new Set(pilot.regions.find(r=>r.regionId===n.regionId).territoryIds),m=new Map();
 for(const s of polygons.filter(s=>set.has(s.territoryId)))for(const pt of s.rings.flat())m.set(pt.x.toFixed(7)+','+pt.y.toFixed(7),pt);
 return [...m.values()];
};
const cap={M:6,V:4,P:2};
const options=(n,points)=>{
 const out=[];
 for(const point of points){
  const anchors=n.nodes.filter(a=>a.kind==='destination'&&degree.get(a.id).size<cap[ds.get(a.id).category]).map(a=>({a,d:dist(a,point)})).filter(a=>a.d<=85).sort((a,b)=>a.d-b.d||a.a.id.localeCompare(b.a.id));
  for(const {a,d} of anchors){if(valid(a,point,n.regionId,false)&&noClash(a,point,a.id)){out.push({point,a,d,region:n.regionId});break;}}
 }return out;
};
const left=earlier.flatMap(n=>options(n,coast(n))),right=options(r04,coast(r04));
let best=null;
for(const a of left)for(const b of right){
 const w=dist(a.point,b.point),score=a.d+w+b.d;
 if(w<0.5||best&&score>=best.score-eps)continue;
 if(valid(a.point,b.point,null,true))best={a,b,w,score};
}
if(!best)throw Error('Aucun désenclavement maritime direct admissible');
const {a,b,w}=best, pair=[a.region,b.region],id=pair.join('-')+':LM:'+a.a.id+'/'+b.a.id;
const nodes=[a,b].map((x,i)=>({id:id+':port'+i,x:x.point.x,y:x.point.y,kind:'port',origin:'auto',protected:false}));
const make=(suffix,from,to,category,regionIds)=>({id:id+':'+suffix,routeId:id,from:from.id,to:to.id,category,bidirectional:true,lengthBB:dist(from,to),regionIds,origin:'auto',version:1,protected:false});
const ss=[make('access0',a.a,nodes[0],ds.get(a.a.id).category==='P'?'CH':'RS',[a.region]),make('sea',nodes[0],nodes[1],'LM-M',pair),make('access1',nodes[1],b.a,ds.get(b.a.id).category==='P'?'CH':'RS',[b.region])];
return {schema:1,generatorVersion:1,protectedExclusions:[],regionIds:pair,source:r04.source,nodes,segments:ss,routes:[{id,from:a.a.id,to:b.a.id,category:'LM-M',lengthBB:best.score,bidirectional:true,regionIds:pair,origin:'auto',protected:false}],report:{reason:'désenclavement candidat ; aucune liaison terrestre directe admissible',from:ds.get(a.a.id).americanName,to:ds.get(b.a.id).americanName,waterLengthBB:w,totalLengthBB:best.score,accessRatios:[1,1]}};
}
