import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {defaultClubConfig} from '../server/club/config.mjs';
import {createClubInitialization,validateFoundation} from '../server/club/initialization.mjs';
import {createApplicationServer} from '../server/application.mjs';
import {token,digest} from '../server/auth/security.mjs';
const input={managerName:'Jean',race:'human',destinationId:'BB-D0001'};
function fixture(){
 const config=defaultClubConfig(),jobs=new Map(),clubs=new Map();let busy=false,failAt=1,preparations=0,draws=0,openError=null;
 const repo={db:{},get:async a=>jobs.get(a),config:async()=>structuredClone(config),destinations:async()=>[{id:'BB-D0001',label:'Village',category:'P'},{id:'BB-D0002',label:'Ville',category:'V'}],club:async a=>clubs.get(a),
  async reserve(a,v){const j={...v,manager_name:v.managerName,race_id:v.race,destination_id:v.destinationId,state:'pending',proofs:{}};jobs.set(a,j);return j;},
  async state(a,s,diagnostic=null){if(jobs.get(a).state!=='completed'){jobs.get(a).state=s;jobs.get(a).diagnostic=diagnostic;}},async draft(a,d){jobs.get(a).draft=d;},async proofs(a,p){jobs.get(a).proofs=p;},
  async complete(a){const j=jobs.get(a);assert.equal(j.draft.players.length,16);assert.equal(Object.keys(j.proofs).length,16);clubs.set(a,{id:j.identity.clubId,name:j.identity.name,treasury:j.config.resources.treasury,players:j.draft.players});j.state='completed';},
  async exclusive(fn){if(busy)throw Object.assign(Error('busy'),{status:409});busy=true;try{return await fn(repo);}finally{busy=false;}}
 };
 const create=()=>createClubInitialization({repository:repo,identity:async()=>({clubId:randomUUID(),name:'Les Faucons'}),prepare:async(c,r,{composition})=>{preparations++;return {referenceRevision:'ref',players:Object.entries(composition).flatMap(([position,count])=>Array.from({length:count},()=>({id:randomUUID(),position_id:position,race_id:r,gender:'male',portrait_config:null}))) }},portraits:{async open(){if(openError)throw openError;return {async generate(){draws++;return {graphic:draws};},async finalize(p){if(failAt--===1)throw Error('interrupted');return {id:p.id};},async verify(p,v){return p.id===v?.id;},async checkReferences(){},async close(){}};}}});
 return {create,config,jobs,clubs,counts:()=>({preparations,draws}),setFailAt:n=>failAt=n,setOpenError:e=>openError=e};
}
test('CLUB05: failed generation resumes same identities and config, no intermediate club',async()=>{
 const f=fixture();let service=f.create();assert.equal((await service.status('a')).state,'new');
 assert.equal((await service.start('a',input)).state,'failed');assert.equal(f.clubs.size,0);
 const job=f.jobs.get('a'),ids=job.draft.players.map(p=>p.id),config=job.draft.players[0].portrait_config;assert.ok(config);assert.equal(f.counts().preparations,1);
 f.config.resources.treasury=20;service=f.create(); // restart with durable job repository
 const done=await service.start('a',null);assert.equal(done.state,'completed');assert.equal(done.club.treasury,100000);assert.deepEqual(done.club.players.map(p=>p.id),ids);assert.deepEqual(done.club.players[0].portrait_config,config);assert.deepEqual(f.counts(),{preparations:1,draws:16});
 assert.equal((await service.start('a',input)).club.id,done.club.id);assert.equal(f.clubs.size,1);
});
test('CLUB05 rejects forged village, invalid inputs and edits after submission',async()=>{
 const f=fixture(),s=f.create();await assert.rejects(s.start('a',{...input,destinationId:'BB-D0002'}),{status:400});assert.equal(f.jobs.size,0);
 for(const v of [{...input,race:'bad'},{...input,managerName:'\u0000'},{...input,accountId:'b'}])assert.throws(()=>validateFoundation(v),{status:400});
 await s.start('a',input);await assert.rejects(s.start('a',{...input,managerName:'Other'}),{status:409});assert.equal((await s.status('b')).state,'new');
});
test('CLUB05 competing requests cannot draw twice',async()=>{const f=fixture(),s=f.create();f.setFailAt(0);const one=s.start('a',input);await assert.rejects(s.start('a',input),{status:409});assert.equal((await one).state,'completed');assert.equal(f.counts().preparations,1);});
test('CLUB06 endpoint uses authenticated owner, Origin and CSRF, never client account',async t=>{
 const f=fixture(),s=f.create(),session=token(),csrf=token();const store={session:async hash=>hash===digest(session)?{account_id:'a',email:'a@example.test'}:null};
 const server=createApplicationServer({auth:{store,clubInitialization:s}});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port,cookie=`bb_session=${session}; bb_csrf=${csrf}`;
 const get=await fetch(base+'/api/club-initialization',{headers:{cookie}});assert.equal(get.status,200);assert.equal((await get.json()).csrf,csrf);
 assert.equal((await fetch(base+'/api/club-initialization')).status,401);
 const post=(body,origin=base)=>fetch(base+'/api/club-initialization',{method:'POST',headers:{cookie,origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body)});
 assert.equal((await post({...input,csrf:token()})).status,403);assert.equal((await post({...input,csrf},'http://other.test')).status,403);assert.equal((await post({...input,csrf,accountId:'b'})).status,400);
 assert.equal((await post({...input,csrf})).status,200);assert.equal(f.jobs.has('a'),true);assert.equal(f.jobs.has('b'),false);
 assert.equal((await (await post({resume:'true',csrf})).json()).state,'completed');
});
test('CLUB05: runtime failure after 16 players exposes safe reason and resumes unchanged',async()=>{
 const f=fixture();f.setFailAt(0);f.setOpenError(Object.assign(Error('private path or token'),{code:'PORTRAIT_GENERATOR_UNAVAILABLE'}));
 const service=f.create(),failed=await service.start('a',input);
 assert.equal(failed.state,'failed');assert.deepEqual(failed.progress,{players:16,portraits:0});
 assert.equal(failed.diagnostic.code,'PORTRAIT_GENERATOR_UNAVAILABLE');
 assert.ok(!JSON.stringify(failed).includes('private path or token'));
 const job=f.jobs.get('a'),ids=job.draft.players.map(p=>p.id),composition=structuredClone(job.composition);
 assert.deepEqual((await service.status('a')).diagnostic,failed.diagnostic);assert.equal(f.clubs.size,0);
 f.setOpenError(null);const done=await f.create().start('a',null);
 assert.equal(done.state,'completed');assert.deepEqual(done.club.players.map(p=>p.id),ids);
 assert.deepEqual(job.composition,composition);assert.deepEqual(f.counts(),{preparations:1,draws:16});
});
test('CLUB05: legacy raw diagnostics are not exposed to the player',async()=>{
 const f=fixture();const s=f.create();await s.start('a',input);
 f.jobs.get('a').diagnostic='postgresql://user:secret@localhost/detail';
 const status=await s.status('a');assert.equal(status.diagnostic.code,'GENERATION_FAILED');
 assert.ok(!JSON.stringify(status).includes('secret'));
});
