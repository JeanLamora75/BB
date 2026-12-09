import { MapCamera, type Bounds, type Point, type Viewport } from './camera.js';

export type DensityCandidate = Readonly<Point & { id: string; regionId: string; category: 'M' | 'V' | 'P' | 'L'; access: 'accessible' | 'locked'; radius: number }>;
export type ProjectedCandidate = DensityCandidate & Readonly<{ screen: Point }>;
export type DensityItem = Readonly<{ id: string; regionId: string; memberIds: readonly string[]; members: readonly ProjectedCandidate[]; count: number; accessibleCount: number; access: 'accessible' | 'mixed' | 'locked'; bounds: Bounds; anchor: Point; radius: number }>;
export type Label = Readonly<{ id: string; rect: Bounds }>;
export type ClusterResolution = Readonly<{ kind: 'zoom'; camera: MapCamera; members: readonly ProjectedCandidate[] }> | Readonly<{ kind: 'list'; members: readonly ProjectedCandidate[] }>;
const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
function radiusValid(radius: number): void { if (!Number.isFinite(radius) || radius < 22) throw new RangeError('Density radius must be at least 22 CSS px'); }
function candidateValid(c: DensityCandidate): void {
  radiusValid(c.radius);
  if (!c.id || !c.regionId || !Number.isFinite(c.x) || !Number.isFinite(c.y) || !['M', 'V', 'P', 'L'].includes(c.category) || !['accessible', 'locked'].includes(c.access)) throw new RangeError('Invalid density candidate');
}
function snapshot(c: DensityCandidate): DensityCandidate { return Object.freeze({ id: c.id, regionId: c.regionId, category: c.category, access: c.access, radius: c.radius, x: c.x, y: c.y }); }
export function getVisibleCandidates(candidates: readonly DensityCandidate[], regionId: string, camera: MapCamera, margin = 0): readonly DensityCandidate[] {
  if (!Number.isFinite(margin) || margin < 0) throw new RangeError('Invalid density margin');
  return Object.freeze(candidates.filter(c => {
    if (c.regionId !== regionId) return false;
    candidateValid(c); const p = camera.worldToScreen(c), m = margin + c.radius;
    return p.x >= -m && p.y >= -m && p.x <= camera.viewport.width + m && p.y <= camera.viewport.height + m;
  }).map(snapshot));
}
export function projectCandidates(candidates: readonly DensityCandidate[], camera: MapCamera): readonly ProjectedCandidate[] {
  return Object.freeze(candidates.map(c => { candidateValid(c); return Object.freeze({ ...snapshot(c), screen: Object.freeze(camera.worldToScreen(c)) }); }));
}
function validate(candidates: readonly ProjectedCandidate[]): void {
  const ids = new Set<string>(), region = candidates[0]?.regionId;
  for (const c of candidates) {
    candidateValid(c);
    if (c.regionId !== region) throw new Error('Mixed region density candidates');
    if (ids.has(c.id)) throw new Error('Duplicate candidate ID: ' + c.id);
    if (!Number.isFinite(c.screen.x) || !Number.isFinite(c.screen.y)) throw new RangeError('Invalid screen point');
    ids.add(c.id);
  }
}
export function detectCollisions(candidates: readonly ProjectedCandidate[], previous: readonly (readonly string[])[] = []): readonly (readonly [string, string])[] {
  validate(candidates);
  const sorted = [...candidates].sort((a,b) => compare(a.id,b.id)), prior = new Map<string, number>();
  previous.forEach((g,i) => { if (g.length > 1) g.forEach(id => { if (prior.has(id)) throw new Error('Duplicate previous group member'); prior.set(id,i); }); });
  const pairs: (readonly [string,string])[] = [];
  for (let i=0;i<sorted.length;i++) for (let j=i+1;j<sorted.length;j++) {
    const a=sorted[i]!, b=sorted[j]!, d=distance(a.screen,b.screen), sum=a.radius+b.radius;
    const retained=prior.has(a.id) && prior.get(a.id)===prior.get(b.id);
    if (retained ? d<=Math.max(56,sum+12) : d<Math.max(48,sum+4)) pairs.push(Object.freeze([a.id,b.id] as const));
  }
  return Object.freeze(pairs);
}
function item(members: readonly ProjectedCandidate[], groupRadius: number): DensityItem {
  const sorted = [...members].sort((a,b)=>compare(a.id,b.id));
  const regionId=sorted[0]!.regionId, memberIds=Object.freeze(sorted.map(c=>c.id)), count=sorted.length;
  const accessibleCount=sorted.filter(c=>c.access==='accessible').length;
  const center={x:sorted.reduce((s,c)=>s+c.screen.x,0)/count,y:sorted.reduce((s,c)=>s+c.screen.y,0)/count};
  // Anchor on an existing member, never on a potentially offshore centroid.
  const anchor=sorted.reduce((a,b)=>distance(b.screen,center)<distance(a.screen,center)?b:a).screen;
  const x=Math.min(...sorted.map(c=>c.x)),y=Math.min(...sorted.map(c=>c.y));
  return Object.freeze({ id:count===1?memberIds[0]!:JSON.stringify([regionId,...memberIds]),regionId,memberIds,members:Object.freeze(sorted),count,accessibleCount,access:accessibleCount===count?'accessible':accessibleCount===0?'locked':'mixed',bounds:Object.freeze({x,y,width:Math.max(...sorted.map(c=>c.x))-x,height:Math.max(...sorted.map(c=>c.y))-y}),anchor:Object.freeze({...anchor}),radius:count===1?sorted[0]!.radius:groupRadius });
}
function itemsCollide(a: DensityItem,b: DensityItem): boolean { return distance(a.anchor,b.anchor)<Math.max(48,a.radius+b.radius+4); }
export function buildClusters(candidates: readonly ProjectedCandidate[], previous: readonly (readonly string[])[] = [], groupRadius = 22): readonly DensityItem[] {
  radiusValid(groupRadius);
  const pairs=detectCollisions(candidates,previous);
  const groups=new Map(candidates.map(c=>[c.id,[Object.freeze({...snapshot(c),screen:Object.freeze({...c.screen})})] as ProjectedCandidate[]]));
  for(const [a,b] of pairs) {
    const left=groups.get(a)!,right=groups.get(b)!;
    if(left!==right) { const joined=[...left,...right]; joined.forEach(c=>groups.set(c.id,joined)); }
  }
  const sortItems=(a:DensityItem,b:DensityItem)=>compare(a.memberIds[0]!,b.memberIds[0]!);
  const items=[...new Set(groups.values())].map(g=>item(g,groupRadius)).sort(sortItems);
  // Each merge decreases the item count, so even cascading collisions terminate.
  let merged=true;
  while(merged) {
    merged=false;
    outer: for(let i=0;i<items.length;i++) for(let j=i+1;j<items.length;j++) {
      const a=items[i]!,b=items[j]!;
      if(itemsCollide(a,b)) { items[i]=item([...a.members,...b.members],groupRadius); items.splice(j,1); merged=true; break outer; }
    }
  }
  return Object.freeze(items.sort(sortItems));
}
export function resolveCluster(group: DensityItem,candidates:readonly DensityCandidate[],camera:MapCamera,groupRadius=22): ClusterResolution {
  radiusValid(groupRadius);
  if(camera.kind!=='region'||group.count<2) return Object.freeze({kind:'list',members:group.members});
  const center={x:group.bounds.x+group.bounds.width/2,y:group.bounds.y+group.bounds.height/2};
  const steps=12;
  for(let i=1;i<=steps&&camera.zoom<6;i++) {
    const zoom=camera.zoom+(6-camera.zoom)*i/steps;
    const next=new MapCamera(camera.bounds,camera.viewport,'region',center,zoom);
    const projected=projectCandidates(getVisibleCandidates(candidates,group.regionId,next),next);
    const items=buildClusters(projected,[group.memberIds],groupRadius);
    const visible=new Set(items.filter(v=>v.count===1&&v.anchor.x-v.radius>=0&&v.anchor.y-v.radius>=0&&v.anchor.x+v.radius<=next.viewport.width&&v.anchor.y+v.radius<=next.viewport.height).map(v=>v.memberIds[0]));
    if(group.memberIds.every(id=>visible.has(id))) return Object.freeze({kind:'zoom',camera:next,members:group.members});
  }
  return Object.freeze({kind:'list',members:group.members});
}
function overlap(a:Bounds,b:Bounds):boolean {return a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;}
function touches(rect:Bounds,p:Point,r:number):boolean {return distance(p,{x:Math.max(rect.x,Math.min(p.x,rect.x+rect.width)),y:Math.max(rect.y,Math.min(p.y,rect.y+rect.height))})<r;}
export function resolveLabels(items:readonly DensityItem[],labels:readonly Label[],selected:string|null=null,focused:string|null=null,viewport?:Viewport):readonly string[] {
  const singles=new Map(items.filter(v=>v.count===1).map(v=>[v.memberIds[0]!,v]));
  const rank=(id:string)=>id===selected?0:id===focused?1:singles.get(id)?.members[0]?.category==='M'?2:singles.get(id)?.members[0]?.category==='V'?3:4;
  const seen=new Set<string>(), accepted:Label[]=[];
  for(const label of [...labels].sort((a,b)=>rank(a.id)-rank(b.id)||compare(a.id,b.id))) {
    if(seen.has(label.id)) throw new Error('Duplicate label ID'); seen.add(label.id);
    const b=label.rect;
    if(![b.x,b.y,b.width,b.height,b.x+b.width,b.y+b.height].every(Number.isFinite)||b.width<=0||b.height<=0) throw new RangeError('Invalid label rectangle');
    if(!singles.has(label.id)||viewport&&(b.x<0||b.y<0||b.x+b.width>viewport.width||b.y+b.height>viewport.height)) continue;
    if(accepted.some(a=>overlap(a.rect,b))||items.some(v=>v!==singles.get(label.id)&&touches(b,v.anchor,v.radius))) continue;
    accepted.push(label);
  }
  return Object.freeze(accepted.map(l=>l.id));
}
export function getDensityDiagnostics(items:readonly DensityItem[]):Readonly<{destinationCount:number;groupCount:number;singleCount:number;residualCollisions:number}> {
  let residualCollisions=0;
  for(let i=0;i<items.length;i++) for(let j=i+1;j<items.length;j++) if(itemsCollide(items[i]!,items[j]!)) residualCollisions++;
  return Object.freeze({destinationCount:items.reduce((s,v)=>s+v.count,0),groupCount:items.filter(v=>v.count>1).length,singleCount:items.filter(v=>v.count===1).length,residualCollisions});
}
