import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {ensureCache,runtimeAttestation} from '../src/portraits/por05-runtime.mjs';
import {persistentAssociations} from '../src/portraits/por05-associations.mjs';
import {assertPrivateFile} from '../src/portraits/por05-permissions.mjs';
const secret='a'.repeat(64),key='b'.repeat(64),key2='c'.repeat(64),value={renderId:'d'.repeat(64),revision:'e'.repeat(64)};
const acl=path=>execFileSync('icacls.exe',[path],{encoding:'utf8',windowsHide:true});
const widen=path=>execFileSync('icacls.exe',[path,'/grant','*S-1-1-0:(R)'],{windowsHide:true});
const python=execFileSync('python',['-c','import sys; print(sys.executable)'],{encoding:'utf8'}).trim();
test('R25-08-D Windows attestation file creation replacement reread and refusal',async()=>{
 const tmp=await realpath(await mkdtemp(join(tmpdir(),'bb-attestation-acl-')));
 try{
 const root=join(tmp,'runtime');await ensureCache(root);
 const path=join(root,'.bb-por05-runtime-v1.json'),opts={cacheRoot:root,secret,python};
 const first=await runtimeAttestation(opts);assert.match(first,/^[a-f0-9]{64}$/);await assertPrivateFile(path);
 const content=await readFile(path);assert.equal(await runtimeAttestation(opts),first);await assertPrivateFile(path);assert.deepEqual(await readFile(path),content);
 // Force real interpreter startup failure to exercise the stored attestation read.
 const old=process.env.PYTHONHOME;process.env.PYTHONHOME=join(tmp,'missing-python-home');
 try{assert.equal(await runtimeAttestation(opts),first);}finally{if(old===undefined)delete process.env.PYTHONHOME;else process.env.PYTHONHOME=old;}
 widen(path);const before=acl(path);
 assert.equal(await runtimeAttestation(opts),null);assert.equal(acl(path),before);assert.deepEqual(await readFile(path),content);
 assert.ok(!(await readdir(root)).some(x=>x.endsWith('.tmp')));
 console.log('GAP25 attestation ACL evidence: create, replace, reread, deny, unchanged');
 }finally{await rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
test('R25-08-D Windows association file creation replacement reread and refusal',async()=>{
 const tmp=await realpath(await mkdtemp(join(tmpdir(),'bb-association-acl-')));
 try{
 const root=join(tmp,'runtime');await ensureCache(root);
 const path=join(root,'.bb-por05-associations-v1.json'),opts={cacheRoot:root,secret};
 const store=persistentAssociations(opts);await store.put(key,value);await assertPrivateFile(path);
 assert.deepEqual(await persistentAssociations(opts).get(key),value);
 await store.put(key2,value);await assertPrivateFile(path);
 const fresh=persistentAssociations(opts);assert.deepEqual(await fresh.get(key),value);assert.deepEqual(await fresh.get(key2),value);
 const content=await readFile(path);widen(path);const before=acl(path);
 assert.equal(await fresh.get(key),undefined);await fresh.put('f'.repeat(64),value);
 assert.equal(acl(path),before);assert.deepEqual(await readFile(path),content);
 assert.ok(!(await readdir(root)).some(x=>x.endsWith('.tmp')));
 console.log('GAP25 association ACL evidence: create, replace, reread, deny, unchanged');
 }finally{await rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
