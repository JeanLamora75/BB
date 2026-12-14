export class Quotas {
 constructor({now=Date.now,general=600,metadata=120,costly=60,parallel=4,maxIdentities=10000}={}){
  Object.assign(this,{now,limits:{general,metadata,costly},parallel,maxIdentities,entries:new Map()});
 }
 entry(id){
  const now=this.now();let e=this.entries.get(id);
  if(!e){
   for(const [key,v] of this.entries)if(!v.active&&now-v.last>=60000)this.entries.delete(key);
   if(this.entries.size>=this.maxIdentities)return null;
   e={general:[],metadata:[],costly:[],active:0,last:now};this.entries.set(id,e);
  }
  e.last=now;return e;
 }
 take(id,kind){
  const e=this.entry(id);if(!e)return null;
  const now=this.now(),a=e[kind];while(a.length&&now-a[0]>=60000)a.shift();
  if(a.length>=this.limits[kind]||(kind==='costly'&&e.active>=this.parallel))return null;
  a.push(now);if(kind!=='costly')return ()=>{};
  e.active++;let released=false;return ()=>{if(!released){released=true;e.active--;}};
 }
}
