import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {CompositionService} from '../../src/portraits/composition-service.mjs';
const rows=[];
mkdirSync('por03-results',{recursive:true});
try{
 for(let i=0;i<100;i++){
   const kind=i%5;
   const s=new CompositionService({workers:1,maxQueue:1,timeoutMs:kind===3?100:60000,maxRetries:1});
   try{
     if(kind===0){
       const a=s.submit({config:{}}),b=s.submit({config:{}});
       assert.equal((await s.submit({config:{}})).diagnostics[0].code,'QUEUE_FULL');
       await Promise.all([a,b]);
     }else if(kind===1){
       const a=s.submit({config:{}});
       s.slots[0].child.kill();
       const r=await a;assert.equal(r.diagnostics[0].code,'INVALID_STRUCTURE');
       assert.equal(r.metrics.attempts,2);
     }else if(kind===2){
       await s.submit({config:{}});await s.close();
       assert.equal((await s.submit({config:{}})).diagnostics[0].code,'SERVICE_CLOSED');
     }else if(kind===3){
       const r=await s.submit({config:{}});
       assert.equal(r.diagnostics[0].code,'DEADLINE_EXCEEDED');
     }else{
       const r=await s.submit({config:{},portrait_path:'custom.png'});
       assert.equal(r.diagnostics[0].code,'CUSTOM_PORTRAIT_PROTECTED');
       assert.equal(r.png,undefined);
     }
     rows.push({i,kind,ok:true});
   }finally{await s.close();}
 }
}finally{writeFileSync('por03-results/resilience.json',JSON.stringify({rows,count:rows.length},null,2));}
