import test from 'node:test';
import assert from 'node:assert/strict';
import {NegativeCache,CircuitBreaker,recoveryPolicies} from '../../src/portraits/por05-recovery.mjs';
for(const [code,[initial,max]] of Object.entries(recoveryPolicies)){
 test('backoff '+code,()=>{
  let t=0;const c=new NegativeCache({now:()=>t,random:()=>1});
  for(let i=1;i<=10;i++){
   const e=c.fail('key',code);
   assert.equal(e.count,i);
   assert.equal(e.until-t,i===10?300000:Math.min(max,Math.ceil(initial*2**(i-1)*1.2)));
   assert.ok(c.blocked('key'));t=e.until;assert.equal(c.blocked('key'),null);
  }
  c.success('key');assert.equal(c.get('key'),null);
 });
}
test('LRU, byte bounds and expiration',()=>{
 let t=0;const c=new NegativeCache({now:()=>t,maxEntries:2,maxBytes:1024});
 c.fail('a','SERVICE_BUSY');c.fail('b','SERVICE_BUSY');c.get('a');c.fail('c','SERVICE_BUSY');
 assert.equal(c.get('b'),null);assert.ok(c.bytes<=1024);assert.ok(c.get('a'));
 t=86400000;assert.equal(c.get('a'),null);assert.equal(c.get('c'),null);assert.equal(c.bytes,0);
 c.fail('x'.repeat(2048),'SERVICE_BUSY');assert.equal(c.entries.size,0);
});
test('durable failures are retained until expiration or invalidation',()=>{
 let t=0;const c=new NegativeCache({now:()=>t});
 c.fail('a','INVALID_CONFIG',{durable:true});t=86399999;assert.ok(c.blocked('a'));
 t++;assert.equal(c.blocked('a'),null);
});
test('circuit consecutive failures, half open exclusivity and recovery',()=>{
 let t=0;const c=new CircuitBreaker({now:()=>t});
 for(let i=0;i<5;i++)c.finish(c.acquire(),'technical');
 assert.equal(c.state,'OPEN');assert.equal(c.acquire(),null);t=15000;
 let p=c.acquire();assert.ok(p.probe);assert.equal(c.acquire(),null);c.finish(p,'technical');
 assert.equal(c.until,45000);t=45000;p=c.acquire();c.finish(p,'technical');
 assert.equal(c.until,105000);t=105000;p=c.acquire();c.finish(p,'success');
 assert.equal(c.state,'CLOSED');assert.ok(c.acquire());
});
test('business errors do not trip circuit; old failures expire',()=>{
 let t=0;const c=new CircuitBreaker({now:()=>t});
 for(let i=0;i<20;i++)c.finish(c.acquire(),'business');
 for(let i=0;i<4;i++)c.finish(c.acquire(),'technical');
 t=30001;c.finish(c.acquire(),'technical');assert.equal(c.state,'CLOSED');
 c.finish(c.acquire(),'success');assert.equal(c.failures.length,0);
});
