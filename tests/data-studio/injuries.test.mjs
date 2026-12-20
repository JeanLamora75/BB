import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,cp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createInjuryStore} from '../../src/data-studio/services/injuries.mjs';
test('injury catalogue edits are validated and revision checked in an isolated copy',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'bb-injuries-'));
 try{
  await cp(new URL('../../data/references/',import.meta.url),join(dir,'data','references'),{recursive:true});
  const store=createInjuryStore(pathToFileURL(dir+'/'));
  const original=await store.list();
  const updated=await store.change('bruise',{severity:'light',durationHours:3,durationMatches:null,revision:original.revision});
  assert.equal(updated.injuries.find(i=>i.id==='bruise').durationHours,3);
  await assert.rejects(store.change('bruise',{severity:'light',durationHours:4,durationMatches:null,revision:original.revision}),{status:409});
  await assert.rejects(store.change('bruise',{severity:'light',durationHours:3,durationMatches:1,revision:updated.revision}),{status:400});
  const created=await store.create('test_injury',{severity:'moderate',durationHours:null,durationMatches:2,revision:updated.revision});
  assert.equal(created.injuries.find(i=>i.id==='test_injury').durationMatches,2);
  assert.deepEqual(created.injuries.find(i=>i.id==='broken_ribs'),original.injuries.find(i=>i.id==='broken_ribs'));
  await assert.rejects(store.create('test_injury',{severity:'moderate',durationHours:null,durationMatches:2,revision:created.revision}),{status:409});
 }finally{await rm(dir,{recursive:true,force:true});}
});
