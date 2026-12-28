// CT16/CT19: verified, session-pinned resources; no gameplay or source mutation.
export const VERSION='world-lab-run-v1';
export const GEOMETRY='W05-bfbb99474943bd144cf90d0a69814dfd9a62683f';
const ARCHIVE='3ee7d89c790d84bf8d1c3beee997852d428d08ccbef29842846c200fae679bf1';
const CATALOGUE='950ee85afb7aac17c1e0a57bc6c611be0da8012b722704a1aaec783370751039';
const names=['eco','standard','hd'], maps=Array.from({length:13},(_,i)=>'R'+String(i).padStart(2,'0')), markers=['B04-M01','B04-V01','B04-P01','B04-L01'];
function check(ok,msg){if(!ok)throw Error('RUN : '+msg)}
function freeze(v){if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
export function validateBootstrap(b){
  check(b?.schemaVersion===1&&b.version===VERSION&&b.geometryVersion===GEOMETRY&&b.archiveSha256===ARCHIVE&&b.catalogueSha256===CATALOGUE,'version incompatible');
  check(Object.keys(b.assets).length===92&&Object.keys(b.profiles).length===3,'inventaire incomplet');
  const used=new Set(),paths=new Set();
  for(const [id,a] of Object.entries(b.assets)){
    check(id===a.assetId&&names.includes(a.profile)&&['map','frame','marker'].includes(a.kind)&&Number.isSafeInteger(a.width)&&Number.isSafeInteger(a.height)&&a.width>0&&a.height>0&&Number.isSafeInteger(a.bytes)&&a.bytes>0&&a.decodedRgbaBytes===a.width*a.height*4,'métadonnées invalides');
    check(/^[0-9a-f]{64}$/.test(a.sha256)&&/^(maps|markers)\/world-lab-run-v1\/[a-zA-Z0-9_/-]+\.webp$/.test(a.path)&&a.path.startsWith(a.kind==='marker'?'markers/':'maps/')&&!paths.has(a.path),'chemin ou empreinte invalide');paths.add(a.path);
    if(a.kind!=='marker'){const [s,c,d,t,x,y]=a.transform;check(a.transform.length===6&&a.transform.every(Number.isFinite)&&s===t&&s>0&&c===0&&d===0&&a.viewBounds.length===4&&a.viewBounds.every(Number.isFinite)&&a.viewBounds[2]>0&&a.viewBounds[3]>0,'matrice invalide')}
    else check(a.mapId===null&&a.transform===null&&Math.abs(a.anchorPixels[0]-a.width/2)<1e-8&&Math.abs(a.anchorPixels[1]-a.height)<1e-8&&a.targetCss[0]===44&&a.targetCss[1]===44,'ancre invalide');
  }
  for(const profile of names){
    const p=b.profiles[profile];check(Object.keys(p.maps).length===13&&Object.keys(p.markers).length===4,'profil incomplet');
    let symbolBytes=0;
    for(const mid of markers){const id=p.markers[mid],a=b.assets[id];check(a?.kind==='marker'&&a.profile===profile&&id.startsWith('RUN-'+mid+'-'),'symbole incompatible');used.add(id);symbolBytes+=a.bytes}
    check(symbolBytes<=p.limits.symbols,'budget symboles');
    for(const rid of maps){const m=p.maps[rid],f=b.assets[m?.fund],alt=b.assets[m?.frameFund],frame=b.assets[m?.frame];const budget=rid==='R00'?p.limits.world:p.limits.region;
      check(f?.kind==='map'&&alt?.kind==='map'&&frame?.kind==='frame'&&[f,alt,frame].every(a=>a.mapId===rid&&a.profile===profile)&&f.bytes<=budget&&alt.bytes+frame.bytes<=budget,'paire ou budget incompatible');
      check([f,alt,frame].every(a=>JSON.stringify(a.viewBounds)===JSON.stringify(f.viewBounds)),'cadrage incompatible');
      for(const id of [m.fund,m.frameFund,m.frame])used.add(id)
    }
  }
  check(used.size===92,'ressource orpheline');
  for(const rid of maps){const ref=b.assets[b.profiles.standard.maps[rid].fund].viewBounds;check(names.every(n=>JSON.stringify(b.assets[b.profiles[n].maps[rid].fund].viewBounds)===JSON.stringify(ref)),'cadrages divergents')}
  return freeze(b)
}
export function rasterMatrix(camera,a){const m=camera.getMatrix(),[s,, ,t,x,y]=a.transform;return [m.a/s,0,0,m.d/t,m.e-m.a*x/s,m.f-m.d*y/t]}
export function presentationBounds(frame){
  if(!frame||frame.kind!=='frame')throw Error('Cadre invalide');
  const [a,,,d,e,f]=frame.transform,[x,y,w,h]=frame.viewBounds;
  const left=Math.min(x,-e/a),top=Math.min(y,-f/d);
  const right=Math.max(x+w,(frame.width-e)/a),bottom=Math.max(y+h,(frame.height-f)/d);
  return {x:left,y:top,width:right-left,height:bottom-top};
}
export function chooseProfile(request,viewport,dpr,connection){
  if(names.includes(request))return request;
  return connection?.saveData||['slow-2g','2g','3g'].includes(connection?.effectiveType)||Math.max(viewport.width,viewport.height)*Math.max(1,dpr||1)<=1024?'eco':'standard'
}
export function selectVariant(b,rid,request,withFrame,viewport,dpr,connection){
  const wanted=chooseProfile(request,viewport,dpr,connection),mobile=viewport.width<=700;
  const cap=mobile?b.memory.mobileNormalBytes:b.memory.desktopTransitionBytes;
  for(let i=names.indexOf(wanted);i>=0;i--){
    const profile=names[i],m=b.profiles[profile].maps[rid],f=b.assets[m.fund],alt=b.assets[m.frameFund],frame=b.assets[m.frame];
    if(withFrame&&alt.decodedRgbaBytes+frame.decodedRgbaBytes<=cap)return {profile,fund:alt,frame,requested:wanted};
    if(f.decodedRgbaBytes<=cap)return {profile,fund:f,frame:null,requested:wanted};
  }throw Error('Aucun profil compatible')
}
export class CompressedCache{
  constructor(cap){this.cap=cap;this.values=new Map();this.bytes=0;this.pins=new Set();this.evictions=0}
  get(id){const v=this.values.get(id);if(v){this.values.delete(id);this.values.set(id,v)}return v}
  protect(ids){this.pins=new Set(ids);this.trim()}
  setCap(cap){this.cap=cap;this.trim()}
  trim(){while(this.bytes>this.cap){const next=[...this.values].find(([k])=>!this.pins.has(k));if(!next)break;const [k,v]=next;this.values.delete(k);this.bytes-=v.size;this.evictions++}}
  put(id,v){if(v.size>this.cap)return;if(this.values.has(id)){this.bytes-=this.values.get(id).size;this.values.delete(id)}this.values.set(id,v);this.bytes+=v.size;this.trim()}
  status(){return {bytes:this.bytes,cap:this.cap,entries:this.values.size,pinned:this.pins.size,evictions:this.evictions}}
}
async function verifyBytes(bytes,a){
  check(bytes.byteLength===a.bytes,'taille '+a.assetId);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');check(hash===a.sha256,'empreinte '+a.assetId);
  return new Blob([bytes],{type:'image/webp'})
}
export async function verifiedBlob(base,a,signal,fetcher=fetch){
  const res=await fetcher(new URL(a.path,base),{signal,cache:'no-store'});check(res.ok,'HTTP '+res.status+' '+a.assetId);
  return verifyBytes(await res.arrayBuffer(),a)
}
// Cache Storage only, no Service Worker and no modification of other namespaces.
// Web Locks serialize inventory, LRU and writes across tabs of this origin.
export const CACHE_NAME='bb-world-assets-v1-'+CATALOGUE;
export class PersistentAssets{
  constructor(base,boot){this.base=base;this.boot=boot;this.cap=boot.memory.cacheMobileSoftBytes;this.hard=boot.memory.cacheMobileMaxBytes;this.stats={hits:0,misses:0,invalid:0,evictions:0,errors:0,writes:0,bytes:0,entries:0};this.available=typeof globalThis.caches!=='undefined'&&typeof globalThis.navigator?.locks?.request==='function';this.byUrl=new Map(Object.values(boot.assets).map(a=>[new URL(a.path,base).href,a]))}
  configure(mobile){this.cap=mobile?this.boot.memory.cacheMobileSoftBytes:this.boot.memory.cacheDesktopSoftBytes;this.hard=mobile?this.boot.memory.cacheMobileMaxBytes:this.boot.memory.cacheDesktopMaxBytes}
  async locked(fn){if(!this.available)return null;try{return await navigator.locks.request(CACHE_NAME,async()=>fn(await caches.open(CACHE_NAME)))}catch{this.stats.errors++;return null}}
  async inventory(cache){
    const rows=[];
    for(const key of await cache.keys()){
      const a=this.byUrl.get(key.url),res=await cache.match(key);
      // Unknown entries in our exact version namespace are not dependencies.
      if(!a||!res||res.headers.get('x-bb-sha256')!==a.sha256||Number(res.headers.get('x-bb-bytes'))!==a.bytes){await cache.delete(key);this.stats.invalid++;continue}
      rows.push({key,id:a.assetId,bytes:a.bytes,stamp:Number(res.headers.get('x-bb-used'))||0})
    }
    return rows
  }
  async trim(cache,protectedIds,extra=0,replaceId=null){
    const rows=await this.inventory(cache);let total=rows.reduce((n,x)=>n+x.bytes,0),count=rows.length;
    const replaced=rows.find(x=>x.id===replaceId);let projected=total-(replaced?.bytes||0)+extra;
    for(const row of rows.sort((a,b)=>a.stamp-b.stamp||a.id.localeCompare(b.id))){
      if(projected<=this.cap)break;
      if(row.id===replaceId||protectedIds.has(row.id))continue;
      if(await cache.delete(row.key)){total-=row.bytes;projected-=row.bytes;count--;this.stats.evictions++}
    }
    this.stats.bytes=total;this.stats.entries=count;
    return projected<=this.cap&&projected<=this.hard
  }
  async get(a,protectedIds){
    return this.locked(async cache=>{
      const key=new URL(a.path,this.base).href,res=await cache.match(key);
      if(!res){this.stats.misses++;await this.trim(cache,protectedIds);return null}
      let blob;
      try{blob=await verifyBytes(await res.arrayBuffer(),a)}catch{await cache.delete(key);this.stats.invalid++;this.stats.misses++;await this.trim(cache,protectedIds);return null}
      this.stats.hits++;
      // Best-effort recency update; a quota error must not prevent a verified hit.
      try{await cache.put(key,this.response(a,blob))}catch{this.stats.errors++}
      await this.trim(cache,protectedIds);return blob
    })
  }
  response(a,blob){return new Response(blob,{headers:{'Content-Type':'image/webp','x-bb-sha256':a.sha256,'x-bb-bytes':String(a.bytes),'x-bb-used':String(Date.now())}})}
  async put(a,blob,protectedIds){
    return this.locked(async cache=>{
      if(!await this.trim(cache,protectedIds,a.bytes,a.assetId))return false;
      await cache.put(new URL(a.path,this.base).href,this.response(a,blob));this.stats.writes++;
      await this.trim(cache,protectedIds);return true
    })
  }
  status(){return {...this.stats,available:this.available,namespace:CACHE_NAME,softBytes:this.cap,hardBytes:this.hard}}
}
// Break explicit image/source references as soon as a decoded asset is no longer owned.
function releaseDecoded(x){x.image.remove();x.image.removeAttribute('src');URL.revokeObjectURL(x.url)}
export class Artwork {
  constructor(boot,base,host,report,onChange){this.boot=boot;this.base=base;this.host=host;this.report=report;this.onChange=onChange;this.cache=new CompressedCache(boot.memory.cacheMobileSoftBytes);this.persistent=new PersistentAssets(base,boot);this.metrics={memoryHits:0,networkReads:0,cancellations:0,commits:0,failures:0};this.decodeTail=Promise.resolve();this.requestId=0;this.active=[];this.symbols={};this.key='';this.controller=null;this.camera=null;this.presentationFrame=null}
  get ready(){return this.active.length>0}
  get markerArt(){return this.symbols}
  clear(){this.host.replaceChildren();for(const a of this.active)releaseDecoded(a);for(const a of Object.values(this.symbols))releaseDecoded(a);this.active=[];this.symbols={};this.presentationFrame=null;this.cache.protect([]);this.host.parentElement.classList.remove('has-art')}
  cancel(){this.requestId++;if(this.controller&&!this.controller.signal.aborted)this.metrics.cancellations++;this.controller?.abort();this.controller=null}
  paint(camera){this.camera=camera;for(const x of this.active){x.image.style.transform='matrix('+rasterMatrix(camera,x.asset).join(',')+')'}}
  decode(a,signal){
    const work=this.decodeTail.then(()=>this.decodeOne(a,signal));this.decodeTail=work.catch(()=>{});return work
  }
  async decodeOne(a,signal){
    const abort=()=>{if(signal.aborted)throw new DOMException('Aborted','AbortError')};abort();
    let blob=this.cache.get(a.assetId);
    if(blob)this.metrics.memoryHits++;
    else{
      blob=await this.persistent.get(a,this.cache.pins);abort();
      if(!blob){this.metrics.networkReads++;blob=await verifiedBlob(this.base,a,signal);abort();await this.persistent.put(a,blob,this.cache.pins);abort()}
      this.cache.put(a.assetId,blob);
    }
    const url=URL.createObjectURL(blob),image=new Image();image.alt='';image.draggable=false;image.src=url;
    try{await image.decode();check(image.naturalWidth===a.width&&image.naturalHeight===a.height,'dimensions décodées');if(signal.aborted)throw new DOMException('Aborted','AbortError');return {asset:a,url,image}}catch(e){releaseDecoded({image,url});throw e}
  }
  async show(rid,request,frame,camera,dpr,connection,fallbackKey=null,fallbackReason=null){
    this.paint(camera);const choice=selectVariant(this.boot,rid,request,frame,camera.viewport,dpr,connection);
    const mobile=camera.viewport.width<=700;
    this.cache.setCap(mobile?this.boot.memory.cacheMobileSoftBytes:this.boot.memory.cacheDesktopSoftBytes);this.persistent.configure(mobile);
    const key=fallbackKey??[rid,choice.profile,choice.frame?.assetId||'none'].join(':');if(this.key===key&&!fallbackKey)return;
    this.key=key;this.cancel();this.clear();this.presentationFrame=choice.frame;this.cache.protect([choice.fund.assetId,...(choice.frame?[choice.frame.assetId]:[]),...(rid==='R00'?[]:Object.values(this.boot.profiles[choice.profile].markers))]);const seq=this.requestId,ctl=new AbortController();this.controller=ctl;
    this.report('Chargement '+rid+' — '+choice.profile+'…');this.onChange();
    let pending=[];
    try{
      // Sequential decode avoids an unbounded number of decoded maps on rapid navigation.
      const variants=[choice.fund,...(choice.frame?[choice.frame]:[])];
      for(const a of variants)pending.push(await this.decode(a,ctl.signal));
      const symbols={};if(rid!=='R00'){for(const [mid,id] of Object.entries(this.boot.profiles[choice.profile].markers)){const x=await this.decode(this.boot.assets[id],ctl.signal);pending.push(x);symbols[mid[4]]=x}}
      if(seq!==this.requestId||ctl.signal.aborted)throw new DOMException('Obsolete','AbortError');
      this.active=pending.slice(0,variants.length);this.symbols=symbols;pending=[];this.metrics.commits++;this.controller=null;
      for(const x of this.active){x.image.width=x.asset.width;x.image.height=x.asset.height;x.image.dataset.asset=x.asset.assetId;this.host.append(x.image)}
      this.host.parentElement.classList.add('has-art');this.paint(this.camera);this.report('RUN '+rid+' — '+choice.profile+(choice.frame?' avec cadre':'')+(fallbackReason?' ('+fallbackReason+')':choice.profile!==choice.requested?' (profil réduit)':frame&&!choice.frame?' (cadre désactivé : budget mémoire)':'')+' · défi simulé');this.onChange();
    }catch(e){for(const x of pending)releaseDecoded(x);if(seq!==this.requestId||ctl.signal.aborted)return;
      this.metrics.failures++;this.controller=null;
      if(choice.frame){await this.show(rid,choice.profile,false,this.camera,dpr,connection,key,'repli sans cadre');return}
      if(choice.profile!=='eco'){await this.show(rid,'eco',false,this.camera,dpr,connection,key,'repli Économique');return}
      this.presentationFrame=null;this.cache.protect([]);this.report('Fond RUN indisponible — géométrie de secours. '+e.message);this.onChange()
    }
  }
  getDiagnostics(){return {version:VERSION,active:this.active.map(x=>x.asset.assetId),decodedMapBytesEstimated:this.active.reduce((n,x)=>n+x.asset.decodedRgbaBytes,0),decodedSymbolBytesEstimated:Object.values(this.symbols).reduce((n,x)=>n+x.asset.decodedRgbaBytes,0),memoryCache:this.cache.status(),persistentCache:this.persistent.status(),...this.metrics}}
  retry(){this.key=''}
}
