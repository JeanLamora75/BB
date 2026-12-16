import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CompositionService,validWorkerReply} from '../../src/portraits/composition-service.mjs';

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

test('reject incomplete and mismatched worker replies',()=>{
  const header=Buffer.alloc(33);
  Buffer.from('89504e470d0a1a0a','hex').copy(header);
  header.writeUInt32BE(512,16);
  header.writeUInt32BE(512,20);
  header[25]=6;
  const truncated={id:'a',ok:true,png:header.toString('base64'),metrics:{},provenance:{}};
  assert.equal(validWorkerReply(truncated,'a'),false);
  assert.equal(validWorkerReply({...truncated,png:'%%%invalid'},'a'),false);
  assert.equal(validWorkerReply({id:'b',ok:false,diagnostics:[{code:'ERROR'}]},'a'),false);
  assert.equal(validWorkerReply({id:'a',ok:false},'a'),false);
  assert.equal(validWorkerReply({id:'a',ok:false,diagnostics:[{code:'ERROR'}],png:'bad'},'a'),false);
  assert.equal(validWorkerReply({id:'a',ok:false,diagnostics:[{code:'ERROR'}]},'a'),true);
});

test('valid PNG envelope and SHA256 transport corruption',async()=>{
  const {createHash}=await import('node:crypto');
  const {execFileSync}=await import('node:child_process');
  const png=execFileSync(process.env.PYTHON||'python',['-c','import sys; from PIL import Image; Image.new("RGBA",(512,512),(10,20,30,128)).save(sys.stdout.buffer,format="PNG")']);
  const result={id:'a',ok:true,png:png.toString('base64'),metrics:{pngSha256:createHash('sha256').update(png).digest('hex')},provenance:{}};
  assert.equal(validWorkerReply(result,'a'),true);
  const corrupted=Buffer.from(png);
  corrupted[40]^=1;
  assert.equal(validWorkerReply({...result,png:corrupted.toString('base64')},'a'),false);
});

test('anticipated requests are served despite sustained interactive traffic',async()=>{
  const service=new CompositionService({workers:1,maxQueue:32,timeoutMs:120000});
  const order=[];
  const submit=(id,priority)=>service.submit({id,config:{}},{priority}).then(r=>{assert.equal(r.diagnostics[0].code,'INVALID_STRUCTURE');order.push(r.id);});
  try{
    await Promise.all([submit('first','interactive'),submit('anticipated','anticipated'),...Array.from({length:16},(_,i)=>submit('urgent-'+i,'interactive'))]);
    assert.ok(order.indexOf('anticipated')<=8,JSON.stringify(order));
    assert.equal(order.length,18);
  }finally{await service.close();}
});

test('spawned renderer failure is recovered by the supervisor',async()=>{
  const {execFileSync}=await import('node:child_process');
  const python=process.env.PYTHON||'python';
  const config=JSON.parse(execFileSync(python,['-c','import json; from pathlib import Path; from scripts.portraits.v2.por02.generator import Generator; print(json.dumps(Generator(Path.cwd()).generate("human","male",mode="qualification",seed="child-failure")["config"]))'],{encoding:'utf8'}));
  const service=new CompositionService({python,workers:1,timeoutMs:120000,maxRetries:1});
  try{
    const first=await service.submit({config,mode:'qualification'});
    assert.equal(first.ok,true,JSON.stringify(first.diagnostics));
    process.kill(first.metrics.workerPid,'SIGKILL');
    const next=await service.submit({config,mode:'qualification'});
    assert.equal(next.ok,true,JSON.stringify(next.diagnostics));
    assert.notEqual(next.metrics.workerPid,first.metrics.workerPid);
    assert.equal(next.metrics.pixelSha256,first.metrics.pixelSha256);
    assert.equal(next.metrics.attempts,2);
  }finally{await service.close();}
});
