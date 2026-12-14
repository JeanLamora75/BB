import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CompositionService} from '../../src/portraits/composition-service.mjs';

test('native spawn protocol, saturation and structured rejection',async()=>{
  const service=new CompositionService({workers:1,maxQueue:1,timeoutMs:60000});
  try{
    const first=service.submit({id:'a',config:{}});
    const second=service.submit({id:'b',config:{}},{priority:'anticipated'});
    const third=await service.submit({id:'c',config:{}});
    assert.equal(third.diagnostics[0].code,'QUEUE_FULL');
    for(const result of await Promise.all([first,second])){
      assert.equal(result.ok,false);
      assert.equal(result.diagnostics[0].code,'INVALID_STRUCTURE');
    }
    const pid=service.slots[0].child.pid;
    const result=await service.submit({id:'d',config:{}});
    assert.equal(result.id,'d');
    assert.equal(service.slots[0].child.pid,pid);
  }finally{await service.close();}
});

test('pool options and shutdown',async()=>{
  assert.throws(()=>new CompositionService({workers:3}));
  for(const workers of [1,2,4]){
    const service=new CompositionService({workers});
    assert.equal(service.slots.length,workers);
    await service.close();
    assert.equal((await service.submit({})).diagnostics[0].code,'SERVICE_CLOSED');
  }
});
