import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdtemp,realpath,mkdir,chmod,writeFile,rm,lstat} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {ensureCache,localAssociationSecret} from '../src/portraits/por05-runtime.mjs';
import {assertPrivateDirectory,assertPrivateFile} from '../src/portraits/por05-permissions.mjs';
import {PortraitResolver} from '../src/portraits/por05-resolver.mjs';
import {portraitHandler} from '../src/portraits/por05-http.mjs';
const id='11111111-1111-4111-8111-111111111111',cached='22222222-2222-4222-8222-222222222222',path=id=>'/api/v1/players/'+id+'/portrait';
test('R25-08-D native OS permissions: new private runtime, reject unsafe existing directory and secret',async()=>{
 const tmp=await realpath(await mkdtemp(join(tmpdir(),'bb-permissions-')));
 try{
 const root=join(tmp,'runtime');
 const ownerEvidence=await ensureCache(root);
 if(process.platform==='win32')console.log('GAP25 Windows ownership evidence',ownerEvidence||'already private at creation');
 await assertPrivateDirectory(root);
 const secret=await localAssociationSecret(root);
 assert.match(secret,/^[a-f0-9]{64}$/);
 const file=join(root,'.bb-por05-association-secret-v1');
 await assertPrivateFile(file);
 const bad=join(tmp,'unsafe');await mkdir(bad,{mode:0o755});
 if(process.platform==='win32'){
  // Add a read grant to Everyone using a well-known SID, independent of OS locale.
  execFileSync('icacls.exe',[bad,'/grant','*S-1-1-0:(OI)(CI)(RX)'],{windowsHide:true});
  const before=execFileSync('icacls.exe',[bad],{encoding:'utf8',windowsHide:true});
  await assert.rejects(ensureCache(bad));
  assert.equal(execFileSync('icacls.exe',[bad],{encoding:'utf8',windowsHide:true}),before);
  execFileSync('icacls.exe',[file,'/grant','*S-1-1-0:(R)'],{windowsHide:true});
  const secretAcl=execFileSync('icacls.exe',[file],{encoding:'utf8',windowsHide:true});
  assert.equal(await localAssociationSecret(root),null);
  assert.equal(execFileSync('icacls.exe',[file],{encoding:'utf8',windowsHide:true}),secretAcl);
 }else{
  assert.equal((await lstat(root)).mode&0o777,0o700);
  assert.equal((await lstat(file)).mode&0o777,0o600);
  await chmod(bad,0o755);await assert.rejects(ensureCache(bad));
  await chmod(file,0o644);
 }
 assert.equal(await localAssociationSecret(root),null);
 await assert.rejects(ensureCache(root));
 }finally{await rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
});
test('R25-08-Q HTTP 429 at all exact contractual thresholds, cached access unaffected',async()=>{
 let time=0,hold=false,started=0,release;
 let gate=Promise.resolve();
 const r=new PortraitResolver({now:()=>time,authenticate:async req=>req.request.headers.authorization??null,authorize:async()=> 'allow',snapshot:async playerId=>({id:playerId,portrait_config:{},portrait_path:null}),
 inspect:async(player)=>player.id===cached?{bytes:Buffer.from('cached'),renderId:'a'.repeat(64)}:{associated:true,revision:'b'.repeat(64)},
 materialize:async()=>{if(hold){started++;await gate;}return {bytes:Buffer.from('render'),renderId:'b'.repeat(64)};},
 neutral:()=>{throw Error('unexpected neutral');}});
 // Inject the same simulated clock into the default quotas without reducing limits.
 r.quotas.now=()=>time;
 const handler=portraitHandler(r),server=createServer(async(req,res)=>{if(!await handler(req,res,new URL(req.url,'http://localhost'))){res.writeHead(404);res.end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const get=(identity,route)=>fetch('http://127.0.0.1:'+server.address().port+route,{headers:{authorization:identity}});
 const success=async(identity,route,n)=>{for(let i=0;i<n;i++){const res=await get(identity,route);assert.equal(res.status,200);await res.arrayBuffer();}};
 const limited=async(identity,route)=>{const res=await get(identity,route);assert.equal(res.status,429);assert.equal(res.headers.get('retry-after'),'60');assert.equal(res.headers.get('cache-control'),'no-store');assert.equal(res.headers.get('x-content-type-options'),'nosniff');assert.equal(res.headers.get('etag'),null);assert.match(res.headers.get('content-type'),/^application\/json/);assert.deepEqual(await res.json(),{code:'RATE_LIMITED'});};
 try{
 await success('general',path(cached),600);await limited('general',path(cached));
 await success('metadata',path(cached)+'/metadata',120);await limited('metadata',path(cached)+'/metadata');
 await success('costly',path(id),60);await limited('costly',path(id));await success('costly',path(cached),1);
 hold=true;gate=new Promise(resolve=>{release=resolve;});
 const pending=Array.from({length:4},()=>get('parallel',path(id)));
 for(let i=0;i<200&&started<4;i++)await new Promise(resolve=>setTimeout(resolve,5));
 assert.equal(started,4);await limited('parallel',path(id));await success('parallel',path(cached),1);
 release();for(const res of await Promise.all(pending)){assert.equal(res.status,200);await res.arrayBuffer();}
 hold=false;time=60000;
 await success('general',path(cached),1);await success('metadata',path(cached)+'/metadata',1);await success('costly',path(id),1);
 console.log('GAP25 HTTP quota evidence',JSON.stringify({general:601,metadata:121,costly:61,parallel:5,cachedDuringSaturation:true}));
 }finally{release?.();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
