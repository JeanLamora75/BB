import {TileLoader,loadManifest,density,selectLevel,visibleTiles,TRANSFORM,coverageCost,fitsCoverage,partitionCoverage} from './v3-tile-loader.mjs';

// Limits are experimental allocation limits, not performance acceptance thresholds.
// Both loaders have independent ownership; at most two decoded sets coexist.
export const experimentalLimits=Object.freeze({maxBytes:64*1024*1024,maxEntries:64});
export const smoothstep=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function tileMatrix(tile,camera,factor){
 const m=camera.getMatrix(),sx=TRANSFORM[0]*factor,sy=TRANSFORM[3]*factor;
 return [m.a/sx,0,0,m.d/sy,m.e+tile.x*m.a/sx,m.f+tile.y*m.d/sy];
}
export function nextAdjacent(current,target){return current===null?target:current+Math.sign(target-current)}
// Presentation-only terrestrial road grading; authenticated tiles stay unchanged.
function drawStyledTile(ctx,t){
 const previous=ctx.filter;
 if(t.layer==='terrestrial'&&typeof previous==='string')ctx.filter='brightness(0.94) saturate(1.38) contrast(1.08)';
 try{ctx.drawImage(t.bitmap,0,0)}finally{if(typeof previous==='string')ctx.filter=previous}
}
export class V3Artwork{
 constructor(base,canvas,{onReady=()=>{},onError=()=>{},onFrame=()=>{},limits=experimentalLimits,loaderFactory=(b,o)=>new TileLoader(b,o),manifestLoader=loadManifest}={}){
  this.base=base;this.canvas=canvas;this.limits=limits;this.onReady=onReady;this.onError=onError;this.onFrame=onFrame;this.manifestLoader=manifestLoader;
  const reserve={maxEntries:18,maxBytes:15397776};
  if(limits.maxEntries<=reserve.maxEntries||limits.maxBytes<=reserve.maxBytes)throw Error('bornes incompatibles avec secours Z−1');
  this.reserve=reserve;this.fallbackLoader=loaderFactory(base,reserve);this.fallbackTiles=[];
  this.slotLimits=[{maxEntries:limits.maxEntries-reserve.maxEntries,maxBytes:limits.maxBytes-reserve.maxBytes},limits];
  this.slots=[0,1].map((_,i)=>({loader:loaderFactory(base,this.slotLimits[i]),level:null,tiles:[],key:'',i,composed:false}));
  this.active=null;this.pending=null;this.selected=null;this.seq=0;this.enabled=false;this.frame=0;this.camera=null;this.dpr=1;this.blend=0;this.requestKey='';
  this.publishedMatrix=null;this.coverageHistory=[];
  this.scratch=[document.createElement('canvas'),document.createElement('canvas')];
 }
 get ready(){return this.active!==null}
 async enable(){
  this.disable();this.enabled=true;const seq=this.seq;
  try{const m=await this.manifestLoader(this.base);if(seq!==this.seq||!this.enabled)return false;this.manifest=m;
   const full={viewport:{width:1448,height:1086},getMatrix:()=>({a:1,b:0,c:0,d:1,e:0,f:0})};
   const tiles=visibleTiles(m,0,full),cost=coverageCost(tiles);
   if(cost.entries!==18||cost.decodedBytes!==15397776)throw Error('inventaire secours Z−1 incompatible');
   const ready=await this.fallbackLoader.requestTiles(tiles);
   if(seq!==this.seq||!this.enabled)return false;
   this.fallbackTiles=ready;return true}
  catch(e){if(seq===this.seq&&this.enabled)this.fail(e);return false}
 }
 disable(){
  this.enabled=false;this.seq++;cancelAnimationFrame(this.frame);this.frame=0;this.active=null;this.pending=null;this.selected=null;this.requestKey='';this.blend=0;this.manifest=null;
  this.fallbackLoader.clear();this.fallbackTiles=[];
  for(const s of this.slots){s.loader.clear();s.level=null;s.tiles=[];s.key='';s.composed=false}
  this.publishedMatrix=null;this.canvas.style.transform='';this.canvas.hidden=true;this.canvas.parentElement.classList.remove('v3-covered');this.canvas.width=1;this.canvas.height=1;
  for(const c of this.scratch){c.width=1;c.height=1}
 }
 fail(e){this.disable();this.onError(e)}
 renderKey(camera,dpr,roads){return JSON.stringify([camera.getMatrix(),camera.viewport,dpr,roads])}
 signature(level,camera){return visibleTiles(this.manifest,level,camera).map(t=>t.path).join('|')}
 update(camera,dpr,roads=true){
  if(!this.enabled||!this.manifest||!this.fallbackTiles.length)return;
  this.camera=camera;this.dpr=dpr;this.roads=roads;
  this.selected=selectLevel(density(camera,dpr),this.selected);
  // A camera move can change coverage while a transition is running. Preserve
  // the current weighted image until a verified replacement is ready.
  // Freeze the last complete viewport when its coverage is obsolete. Do not clear it.
  const covered=this.active&&this.active.key===this.signature(this.active.level,camera)&&(!this.active.composed||this.active.renderKey===this.renderKey(camera,dpr,roads));
  if(covered&&!this.frame)this.paint();
  else if(this.active&&this.publishedMatrix){
   // Reproject the last complete viewport instead of leaving it at stale screen coordinates.
   const old=this.publishedMatrix,m=camera.getMatrix(),sx=m.a/old.a,sy=m.d/old.d;
   this.paintRetained(camera,dpr,roads);
  }
  if(!this.enabled||this.frame)return;
  const target=nextAdjacent(this.active?.level??null,this.selected),key=this.signature(target,camera);
  const oldKey=this.active?this.signature(this.active.level,camera):'';
  const renderKey=this.renderKey(camera,dpr,roads);
  const stale=this.active&&(this.active.key!==oldKey||(this.active.composed&&this.active.renderKey!==renderKey));
  if(this.active?.level===target&&this.active.key===key&&!stale){this.requestKey='';if(this.pending){this.seq++;this.pending.loader.clear();this.pending.tiles=[];this.pending.level=null;this.pending=null}return}
  // Refresh coverage at the current level before stepping to another level.
  // A large viewport change (e.g. region -> world) can make the outgoing
  // raster too expensive to refresh. Keep its reprojected frame while loading
  // the selected affordable level directly, instead of requesting the old level.
  const available=this.slots.find(s=>s!==this.active),budget=this.slotLimits[available.i];
  const fits=index=>fitsCoverage(visibleTiles(this.manifest,index,camera),budget);
  const direct=stale&&!fits(this.active.level);
  const level=direct?this.selected:stale?this.active.level:target;
  const list=visibleTiles(this.manifest,level,camera),wanted=this.signature(level,camera),batched=!fitsCoverage(list,budget),request=level+':'+wanted+(batched?':'+renderKey:'');
  if(this.requestKey===request&&this.pending)return;
  this.requestKey=request;const seq=++this.seq;
  const slot=this.slots.find(s=>s!==this.active);slot.loader.cancel();this.pending=slot;slot.tiles=[];slot.level=null;slot.key='';slot.composed=false;
  const metric={level:level-1,dpr,camera:camera.getMatrix(),viewport:camera.viewport,...coverageCost(list),limits:{...budget},batched,batches:[],completed:false};
  this.coverageHistory.push(metric);if(this.coverageHistory.length>100)this.coverageHistory.shift();
  const prepare=async()=>{
   if(!batched)return slot.loader.requestTiles(list);
   const w=Math.ceil(camera.viewport.width*dpr),h=Math.ceil(camera.viewport.height*dpr);
   if(w*h>4194304)throw Error('surface expérimentale trop grande');
   const c=this.scratch[slot.i];c.width=w;c.height=h;const ctx=c.getContext('2d');
   for(const batch of partitionCoverage(list,budget)){
    const tiles=await slot.loader.requestTiles(batch);
    if(seq!==this.seq||!this.enabled)throw new DOMException('Obsolete','AbortError');
    metric.batches.push({...coverageCost(batch),...slot.loader.diagnostics()});
    for(const t of tiles){if(!roads&&t.layer!=='terrain')continue;ctx.setTransform(...tileMatrix(t,camera,this.manifest.zoomLevels[level].factor).map(v=>v*dpr));drawStyledTile(ctx,t)}
    ctx.resetTransform();slot.loader.clear();
   }
   slot.composed=true;slot.renderKey=renderKey;return [];
  };
  prepare().then(tiles=>{
   if(!this.enabled||seq!==this.seq)return;
   if(batched&&renderKey!==this.renderKey(this.camera,this.dpr,this.roads)){this.pending=null;this.requestKey='';slot.composed=false;slot.loader.clear();this.update(this.camera,this.dpr,this.roads);return}
   slot.tiles=tiles;slot.level=level;slot.key=wanted;metric.completed=true;
   if(!this.active){this.active=slot;this.pending=null;this.requestKey='';this.canvas.hidden=false;this.canvas.parentElement.classList.add('v3-covered');this.paint();this.onReady();this.update(this.camera,this.dpr,this.roads);return}
   // Coverage refresh is atomic: blending incomplete old coverage creates holes.
   if(this.active.level===level||direct||this.active.composed&&this.active.renderKey!==renderKey){const old=this.active;this.active=slot;this.pending=null;this.requestKey='';old.loader.clear();old.tiles=[];old.level=null;old.key='';this.paint();this.onReady();this.update(this.camera,this.dpr,this.roads);return}
   // Smoothstep over an experimental 180 ms interval. Selection hysteresis
   // remains independent. Once started, finish a coherent adjacent transition
   // before following a reversed or multi-level selection.
   const start=performance.now();
   const step=now=>{
    if(!this.enabled||seq!==this.seq)return;
    // If pan/resize invalidates either set, stop blending and retain the last complete frame.
    if(this.active.key!==this.signature(this.active.level,this.camera)||slot.key!==this.signature(slot.level,this.camera)||[this.active,slot].some(s=>s.composed&&s.renderKey!==this.renderKey(this.camera,this.dpr,this.roads))){
     this.frame=0;this.blend=0;this.pending=null;this.requestKey='';slot.loader.clear();slot.tiles=[];slot.level=null;slot.key='';this.update(this.camera,this.dpr,this.roads);return;
    }
    this.blend=smoothstep((now-start)/180);this.paint();this.onFrame?.();if(!this.enabled||seq!==this.seq)return;
    if(this.blend<1){this.frame=requestAnimationFrame(step);return}
    const old=this.active;this.active=slot;this.pending=null;this.blend=0;this.frame=0;this.requestKey='';
    old.loader.clear();old.tiles=[];old.level=null;old.key='';this.paint();this.onReady();this.update(this.camera,this.dpr,this.roads);
   };
   this.frame=requestAnimationFrame(step);
  }).catch(e=>{if(this.enabled&&seq===this.seq&&e.name!=='AbortError')this.fail(e)});
 }
 paint(){
  if(!this.active||!this.camera)return;
  const {width,height}=this.camera.viewport;
  const w=Math.ceil(width*this.dpr),h=Math.ceil(height*this.dpr);
  // Bound viewport buffers too; never allocate a native full-map canvas.
  if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>4194304){this.fail(Error('surface expérimentale trop grande'));return}
  for(const c of [this.canvas]){if(c.width!==w)c.width=w;if(c.height!==h)c.height=h}
  this.publishedMatrix=this.camera.getMatrix();this.canvas.style.transform='';
  this.active.snapshot={matrix:this.camera.getMatrix(),dpr:this.dpr,roads:this.roads};
  this.canvas.style.width=width+'px';this.canvas.style.height=height+'px';
  const draw=(c,s)=>{
   if(s.composed)return;
   if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;
   const ctx=c.getContext('2d');ctx.resetTransform();ctx.clearRect(0,0,w,h);
   for(const t of s.tiles){
    if(!this.roads&&t.layer!=='terrain')continue;
    ctx.setTransform(...tileMatrix(t,this.camera,this.manifest.zoomLevels[s.level].factor).map(v=>v*this.dpr));
    drawStyledTile(ctx,t);
   }
   ctx.resetTransform();
  };
  draw(this.scratch[this.active.i],this.active);
  const ctx=this.canvas.getContext('2d');ctx.resetTransform();ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.globalAlpha=1-this.blend;ctx.drawImage(this.scratch[this.active.i],0,0);
  if(this.pending&&(this.pending.tiles.length||this.pending.composed)&&this.blend>0){draw(this.scratch[this.pending.i],this.pending);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=this.blend;ctx.drawImage(this.scratch[this.pending.i],0,0)}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-over';
  this.drawFallback(ctx,this.camera,this.dpr,this.roads);
  ctx.resetTransform();ctx.globalCompositeOperation='source-over';
 }
 drawFallback(ctx,camera,dpr,roads){
  // Already authenticated, full native extent; paint behind detailed coverage only.
  for(const t of (ctx.globalCompositeOperation==='destination-over'?[...this.fallbackTiles].reverse():this.fallbackTiles)){
   if(!roads&&t.layer!=='terrain')continue;
   ctx.setTransform(...tileMatrix(t,camera,.125).map(v=>v*dpr));
   // Compose Z−1 layers in normal order in a single fallback pass.
   drawStyledTile(ctx,t);
  }
  ctx.resetTransform();
 }
 paintRetained(camera,dpr,roads){
  const w=Math.ceil(camera.viewport.width*dpr),h=Math.ceil(camera.viewport.height*dpr);
  if(w*h>4194304){this.fail(Error('surface expérimentale trop grande'));return}
  const source=this.active.snapshot,buffer=this.scratch[this.active.i],m=camera.getMatrix();
  this.canvas.width=w;this.canvas.height=h;this.canvas.style.width=camera.viewport.width+'px';this.canvas.style.height=camera.viewport.height+'px';this.canvas.style.transform='';
  const ctx=this.canvas.getContext('2d');
  // Paint complete fallback first, then reproject retained detailed viewport if compatible.
  this.drawFallback(ctx,camera,dpr,roads);
  if(source&&source.roads===roads){const o=source.matrix,sx=m.a/o.a,sy=m.d/o.d;ctx.setTransform(sx*dpr/source.dpr,0,0,sy*dpr/source.dpr,(m.e-o.e*sx)*dpr,(m.f-o.f*sy)*dpr);ctx.drawImage(buffer,0,0);ctx.resetTransform()}
  this.publishedMatrix=m;
 }
 diagnostics(){return {enabled:this.enabled,ready:this.ready,selected:this.selected,active:this.active?.level??null,pending:this.pending?.level??null,blend:this.blend,slots:this.slots.map((s,i)=>{const a=s.loader.diagnostics(),b=this.fallbackLoader.diagnostics();return i===0?{entries:a.entries+b.entries,decodedBytes:a.decodedBytes+b.decodedBytes,maxEntries:this.limits.maxEntries,maxBytes:this.limits.maxBytes}:a}),fallback:this.fallbackLoader.diagnostics(),publishedMatrix:this.publishedMatrix,coverageHistory:this.coverageHistory,viewportBytes:[this.canvas,...this.scratch].reduce((n,c)=>n+c.width*c.height*4,0)}}
}
