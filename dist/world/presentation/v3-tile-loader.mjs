// Pinned B01 package. No routing or rendering responsibilities.
export const MANIFEST_SHA='cbbc84eb012c1b2f3167d1b8c7fad9f9d2720b3904097fe983d62c83eed1f23f';
export const FACTORS=Object.freeze([.125,.25,.5,1]);
export const TRANSFORM=Object.freeze([7.226519337016574,0,0,7.2265193370165735,0,0]);
const layers=['terrain','maritime','terrestrial'];
const check=(v,m)=>{if(!v)throw Error('V3 : '+m)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function hash(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
export function validateManifest(m){
 check(m?.schemaVersion===1&&m.worldVersion==='v3-experimental'&&m.status==='experimental_not_for_runtime'&&m.runtimeRoutingApproved===false&&m.fallbackVersion==='legacy','version ou routage');
 check(m.tileSize===512&&same(m.transform,TRANSFORM)&&same(m.worldBounds,[0,0,1448,1086])&&same(m.nativeDimensions,[10464,7848]),'projection');
 for(const [key,path,sha] of [
 ['geographyRef','data/world/geography/pilot.mjs','0561d03b71b1e15e033c6681d7b81a734366f739023a37286a6ed3bd2d0698cf'],
 ['networkRef','data/world/networks/candidates/T2/T2-vue-active.json','13965bb67636769e9fe5ada4323920f6b2492193efd1f77b2178f45156af502a'],
 ['styleRef','assets/world/cartography/styles/r6-b.json','721d5deb08b1d008a262e74b4aceae2885ab269ca4118c881ce3e1ba7b688b03']]){
 check(m[key]?.path===path&&m[key]?.sha256===sha,'référence '+key)}
 check(m.networkRef.purpose==='graphics_only','T2');
 check(Array.isArray(m.zoomLevels)&&m.zoomLevels.length===4,'niveaux');
 const paths=new Set();
 m.zoomLevels.forEach((z,i)=>{
  const f=FACTORS[i],w=10464*f,h=7848*f;
  check(z.level===i-1&&z.factor===f&&z.width===w&&z.height===h,'dimensions niveau');
  check(same(Object.keys(z.layers).sort(),[...layers].sort()),'calques');
  for(const name of layers){
   const l=z.layers[name];check(l.mode===(name==='terrain'?'RGB':'RGBA')&&l.source&&Array.isArray(l.tiles),'calque');
   check(l.tiles.length===Math.ceil(w/512)*Math.ceil(h/512),'couverture');
   for(const t of l.tiles){
    check(Number.isSafeInteger(t.x)&&Number.isSafeInteger(t.y)&&t.x>=0&&t.y>=0&&t.x<w&&t.y<h&&t.x%512===0&&t.y%512===0,'coordonnées');
    check(t.path===name+'/Z'+z.level+'/'+t.x/512+'-'+t.y/512+'.png'&&!paths.has(t.path),'chemin ou doublon');
    check(t.width===Math.min(512,w-t.x)&&t.height===Math.min(512,h-t.y)&&Number.isSafeInteger(t.bytes)&&t.bytes>0&&/^[a-f0-9]{64}$/.test(t.sha256),'métadonnées');
    paths.add(t.path);
   }
  }
 });
 check(paths.size===1362,'inventaire');
 const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v)}return v};
 return freeze(m);
}
export async function parseManifest(bytes){
 check(await hash(bytes)===MANIFEST_SHA,'empreinte manifeste');
 return validateManifest(JSON.parse(new TextDecoder().decode(bytes)));
}
export function density(camera,dpr){
 const q=camera.getMatrix().a*dpr/TRANSFORM[0];check(Number.isFinite(q)&&q>0,'densité');return q;
}
export function selectLevel(q,previous=null){
 check(Number.isFinite(q)&&q>0,'densité');
 if(previous===null){const i=FACTORS.findIndex(f=>q<=f);return i<0?3:i}
 check(Number.isInteger(previous)&&previous>=0&&previous<=3,'niveau précédent');
 let i=previous;while(i<3&&q>FACTORS[i]*1.05)i++;while(i>0&&q<FACTORS[i-1]*.95)i--;return i;
}
export function visibleTiles(manifest,index,camera){
 const z=manifest.zoomLevels[index],m=camera.getMatrix(),v=camera.viewport;
 check(m.a>0&&m.d>0&&m.b===0&&m.c===0&&[m.a,m.d,m.e,m.f,v.width,v.height].every(Number.isFinite)&&v.width>0&&v.height>0,'caméra');
 const sx=TRANSFORM[0]*z.factor,sy=TRANSFORM[3]*z.factor;
 const left=-m.e/m.a*sx,right=(v.width-m.e)/m.a*sx,top=-m.f/m.d*sy,bottom=(v.height-m.f)/m.d*sy;
 return layers.flatMap(layer=>z.layers[layer].tiles.filter(t=>t.x<right&&t.x+t.width>left&&t.y<bottom&&t.y+t.height>top).map(t=>({...t,layer,level:z.level,transform:[m.a/sx,0,0,m.d/sy,m.e+t.x*m.a/sx,m.f+t.y*m.d/sy]})));
}
export function coverageCost(tiles){return {entries:tiles.length,decodedBytes:tiles.reduce((n,t)=>n+t.width*t.height*4,0)}}
export function fitsCoverage(tiles,limits){const c=coverageCost(tiles);return c.entries<=limits.maxEntries&&c.decodedBytes<=limits.maxBytes}
export function partitionCoverage(tiles,limits){
 const batches=[];let batch=[],bytes=0;
 for(const t of tiles){const cost=t.width*t.height*4;check(cost<=limits.maxBytes&&limits.maxEntries>=1,'tuile excède les bornes');
 if(batch.length&&(batch.length>=limits.maxEntries||bytes+cost>limits.maxBytes)){batches.push(batch);batch=[];bytes=0}
 batch.push(t);bytes+=cost}
 if(batch.length)batches.push(batch);return batches
}
export async function loadManifest(base,fetcher=fetch){
 const r=await fetcher(new URL('v3-experimental.json',base),{cache:'no-store'});check(r.ok,'manifeste indisponible');return parseManifest(await r.arrayBuffer());
}
// One owner, one serial decode queue. Returned entries are borrowed until next request/cancel.
export class TileLoader{
 constructor(base,{maxBytes,maxEntries,fetcher=fetch,decode=blob=>createImageBitmap(blob)}){
  check(Number.isSafeInteger(maxBytes)&&maxBytes>0&&Number.isSafeInteger(maxEntries)&&maxEntries>0,'bornes cache');
  this.base=base;this.maxBytes=maxBytes;this.maxEntries=maxEntries;this.fetcher=(...args)=>fetcher(...args);this.decode=decode;this.cache=new Map();this.bytes=0;this.generation=0;this.tail=Promise.resolve();this.controller=null;
 }
 cancel(){this.generation++;this.controller?.abort();this.controller=null}
 clear(){this.cancel();for(const e of this.cache.values())e.bitmap.close();this.cache.clear();this.bytes=0}
 key(t){return MANIFEST_SHA+':'+t.path+':'+t.sha256}
 evict(key){const e=this.cache.get(key);if(e){e.bitmap.close();this.bytes-=e.bytes;this.cache.delete(key)}}
 request(manifest,index,camera){
  return this.requestTiles(visibleTiles(manifest,index,camera));
 }
 requestTiles(wanted){
  this.cancel();const generation=this.generation,ctl=new AbortController();this.controller=ctl;
  const abort=()=>{if(generation!==this.generation||ctl.signal.aborted)throw new DOMException('Obsolete','AbortError')};
  const run=async()=>{
   abort();const required=wanted.reduce((n,t)=>n+t.width*t.height*4,0);
   check(required<=this.maxBytes&&wanted.length<=this.maxEntries,'vue excède les bornes expérimentales');
   const keys=new Set(wanted.map(t=>this.key(t)));
   for(const k of [...this.cache.keys()])if(!keys.has(k))this.evict(k);
   try{
    for(const t of wanted){
     abort();const key=this.key(t);if(this.cache.has(key))continue;
     const r=await this.fetcher(new URL('tiles/'+t.path,this.base),{signal:ctl.signal,cache:'no-store'});check(r.ok,'tuile indisponible '+t.path);
     const bytes=await r.arrayBuffer();abort();check(bytes.byteLength===t.bytes&&await hash(bytes)===t.sha256,'intégrité '+t.path);abort();
     const bitmap=await this.decode(new Blob([bytes],{type:'image/png'}));
     try{abort();check(bitmap.width===t.width&&bitmap.height===t.height,'dimensions '+t.path)}catch(e){bitmap.close();throw e}
     const cost=t.width*t.height*4;this.cache.set(key,{bitmap,bytes:cost});this.bytes+=cost;
    }
    abort();return wanted.map(t=>({...t,bitmap:this.cache.get(this.key(t)).bitmap}));
   }catch(e){for(const k of [...this.cache.keys()])this.evict(k);throw e}
  };
  const task=this.tail.then(run);this.tail=task.catch(()=>{});return task;
 }
 diagnostics(){return {entries:this.cache.size,decodedBytes:this.bytes,maxEntries:this.maxEntries,maxBytes:this.maxBytes}}
}
