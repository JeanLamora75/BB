// Process-local recovery state; no player data is mutated.
export const recoveryPolicies=Object.freeze({
 SERVICE_BUSY:[250,5000], RENDER_FAILED:[1000,60000],
 RESOLUTION_TIMEOUT:[2000,60000], CACHE_UNAVAILABLE:[2000,60000],
 CUSTOM_UNAVAILABLE:[5000,60000]
});
export class NegativeCache {
 constructor({now=Date.now,random=Math.random,maxEntries=10000,maxBytes=16*1024*1024,ttl=86400000,policies=recoveryPolicies}={}){
  for(const code of Object.keys(recoveryPolicies)){const p=policies[code];if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||p[0]<=0||p[1]<p[0]||p[1]>60000)throw TypeError('Invalid recovery policy');}
  Object.assign(this,{now,random,maxEntries,maxBytes,ttl,policies:Object.fromEntries(Object.keys(recoveryPolicies).map(k=>[k,[...policies[k]]])),entries:new Map(),bytes:0});
 }
 delete(key){const e=this.entries.get(key);if(e){this.bytes-=e.bytes;this.entries.delete(key);}}
 get(key){const e=this.entries.get(key);if(!e)return null;if(this.now()>=e.expires){this.delete(key);return null;}this.entries.delete(key);this.entries.set(key,e);return e;}
 fail(key,code,{durable=false}={}){
  const policy=this.policies[code];if(!policy&&!durable)throw new TypeError('Unknown recovery policy');
  const previous=this.get(key),count=(previous?.count??0)+1,now=this.now();
  const [initial,max]=policy??[this.ttl,this.ttl];
  const base=Math.min(max,initial*2**Math.min(count-1,30));
  const delay=durable?this.ttl:count>=10?300000:Math.min(max,Math.ceil(base*(1+0.2*this.random())));
  const e={code,count,until:now+delay,expires:now+this.ttl,durable};
  e.bytes=Buffer.byteLength(JSON.stringify([key,e]))+128;
  this.delete(key);if(e.bytes>this.maxBytes||this.maxEntries<1)return e;
  this.entries.set(key,e);this.bytes+=e.bytes;
  while(this.entries.size>this.maxEntries||this.bytes>this.maxBytes)this.delete(this.entries.keys().next().value);
  return e;
 }
 blocked(key){const e=this.get(key);return e&&this.now()<e.until?e:null;}
 success(key){this.delete(key);}
}
export class CircuitBreaker {
 constructor({now=Date.now}={}){this.now=now;this.state='CLOSED';this.failures=[];this.level=0;this.until=0;this.generation=0;}
 acquire(){
  if(this.state==='HALF_OPEN')return null;
  if(this.state==='OPEN'){if(this.now()<this.until)return null;this.state='HALF_OPEN';}
  return {generation:this.generation,probe:this.state==='HALF_OPEN'};
 }
 finish(ticket,outcome){
  if(!ticket||ticket.generation!==this.generation)return;
  if(outcome==='success'){this.failures=[];this.level=0;this.state='CLOSED';if(ticket.probe)this.generation++;return;}
  if(outcome!=='technical'){if(ticket.probe)this.state='OPEN';return;}
  const now=this.now();this.failures=this.failures.filter(t=>now-t<30000);this.failures.push(now);
  if(ticket.probe||this.failures.length>=5){
   this.until=now+[15000,30000,60000][Math.min(this.level,2)];this.level=Math.min(this.level+1,2);
   this.state='OPEN';this.generation++;this.failures=[];
  }
 }
}
