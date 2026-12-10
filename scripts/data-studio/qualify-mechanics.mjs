import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createDatabase} from '../../src/data-studio/database.mjs';
import {prepareCluster} from './postgres-config.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {startDataStudio} from './server.mjs';
import {drawResolution} from '../../src/data-studio/services/resolutions.mjs';
const prefix='qm_'+randomUUID().replaceAll('-','');
const code=s=>prefix+'_'+s;
const root=fileURLToPath(new URL('../../',import.meta.url));
let db,web,token,stage='initialisation',passed=0;
const check=async(id,fn)=>{stage=id;await fn();passed++;console.log('[MECH-Q] '+id+' : OK');};
const ref=(table,id)=>'api/references/'+table+(id?'/'+id:'');
const mechanics='api/mechanics/';
const resolution=mechanics+'resolutions';
async function req(path,method='GET',data,expected=200,extra={}){
 const headers={'x-bb-token':token??'',...extra};
 if(data!==undefined)headers['Content-Type']='application/json';
 const response=await fetch(web.url+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(30000)});
 const text=await response.text();
 assert.equal(response.status,expected,method+' '+path+' : HTTP '+response.status+' attendu '+expected);
 return response.headers.get('content-type')?.includes('application/json')?JSON.parse(text):text;
}
const init=()=>({health:100,base_strength:4,reputation:10,treasury:1000,active:[]});
const effect=(id,type,value,duration_matches=null,target='character')=>({code:code(id),type,value,duration_matches,target});
const defs=[
 effect('hurt40','health_delta',-40),effect('hurt20','health_delta',-20),effect('hurt10','health_delta',-10),
 effect('injury2','strength_delta',-2,3),effect('injury1','strength_delta',-1,2),
 effect('rep1','reputation_delta',1),effect('rep2','reputation_delta',2),
 effect('heal25','health_delta',25),effect('heal50','health_delta',50),effect('heal75','health_delta',75),
 effect('restore','health_restore',100),effect('credit','treasury_delta',1500,null,'team'),
 effect('debit','treasury_delta',-2000,null,'team'),effect('boost','strength_delta',3,1)
];
const dice=(id,links)=>({resolution:{code:code(id),method:'dice',dice_sides:links.length},outcomes:links.map((effects,i)=>({code:code(id+'_'+(i+1)),face:i+1,effects:effects.map(code)}))});
const fixed=(id,links)=>({resolution:{code:code(id),method:'fixed',dice_sides:null},outcomes:[{code:code(id+'_1'),effects:links.map(code)}]});
const brawl=dice('brawl',[['hurt40','injury2'],['hurt20','injury1'],['hurt10'],[],['rep1'],['rep2']]);
const potion=dice('potion',[['hurt10'],[],['heal25'],['heal50'],['heal75'],['restore']]);
const weighted={resolution:{code:code('weighted'),method:'weighted',dice_sides:null},outcomes:[{code:code('w1'),weight:1,effects:[]},{code:code('w2'),weight:3,effects:['rep1'].map(code)}]};
const credit=fixed('credit_resolution',['credit']);
const save=x=>req(resolution,'POST',x,201);
const load=x=>req(resolution+'/'+x.resolution.code);
const update=(x,expected=200)=>req(resolution+'/'+x.resolution.code,'PUT',x,expected,{'x-bb-confirm-shared':'yes'});
const simulate=(x,state=init(),index=0,expected=200)=>req(mechanics+'simulation/draw','POST',{...x,state,forcedCode:index===null?null:x.outcomes[index].code},expected);
const match=state=>req(mechanics+'simulation/match','POST',{state});
// Read all 22 tables in the verified test database; stable sorted JSON hash.
// No write, no schema change and no reads of bb.
async function snapshot(){
 const {rows}=await db.query("SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname='public' ORDER BY tablename");
 assert.equal(rows.length,22);
 const hash=createHash('sha256');
 for(const {tablename} of rows){
  assert.match(tablename,/^[a-z_]+$/);
  const result=await db.query('SELECT to_jsonb(t)::text AS row FROM public.'+tablename+' t ORDER BY 1');
  hash.update(JSON.stringify([tablename,result.rows.map(r=>r.row)]));
 }
 return hash.digest('hex');
}
try{
 await check('U01 tests unitaires effets resolutions simulation',async()=>{
  const result=spawnSync(process.execPath,['--test','tests/data-studio/effects.test.mjs','tests/data-studio/resolutions.test.mjs','tests/data-studio/simulation.test.mjs'],{cwd:root,stdio:'inherit',windowsHide:true,timeout:120000});
  assert.equal(result.status,0,'Tests unitaires non conformes');
 });
 stage='initialisation bb_test';
 await prepareCluster({verifyOnly:true});await createPostgresRuntime().resume();
 db=await createDatabase('test');assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
 web=await startDataStudio({port:0,db});
 token=(await req('api/config')).token;
 console.log('[MECH-Q] bb_test / bb_test uniquement : '+prefix);
 await check('M01 routes et securite',async()=>{
  for(const name of ['effects','resolutions','simulation'])assert.match(await req('editors/'+name+'.mjs'),/export /);
  await req(mechanics+'simulation/match','POST',{state:init()},403,{'x-bb-token':'invalid'});
  await req(resolution,'POST',brawl,403,{'x-bb-token':'invalid'});
  await req(ref('outcome_effects'),'GET',undefined,404);
 });
 await check('M02 cinq types effets et validation',async()=>{
  for(const e of defs)await req(ref('effects'),'POST',e,201);
  const rows=await req(ref('effects'));for(const e of defs)assert.deepEqual(rows.find(r=>r.code===e.code),e);
  const test=(e,state)=>req(mechanics+'effects/preview','POST',{effect:e,state});
  assert.equal((await test(defs[0],{health:20})).after,0);
  assert.equal((await test(defs[10],{health:60})).after,100);
  assert.equal((await test(defs[3],{strength:4})).after,2);
  assert.equal((await test(defs[6],{reputation:10})).after,12);
  assert.equal((await test(defs[11],{treasury:1000})).after,2500);
  await req(ref('effects'),'POST',effect('bad','treasury_delta',1),400);
 });
 await check('M03 trois methodes et lecture persistante',async()=>{
  for(const x of [brawl,potion,weighted,credit]){
   await save(x);const loaded=await load(x);
   assert.deepEqual(loaded.resolution,x.resolution);
   assert.deepEqual(loaded.outcomes.map(r=>r.code),x.outcomes.map(r=>r.code));
   assert.deepEqual(loaded.outcomes.map(r=>r.effects),x.outcomes.map(r=>r.effects));
  }
  for(const [x,index] of [[brawl,5],[weighted,1],[credit,0]]){
   const loaded=await load(x);
   assert.equal((await req(resolution+'/preview','POST',{...loaded,forcedCode:x.outcomes[index].code})).code,x.outcomes[index].code);
   const random=await req(resolution+'/preview','POST',loaded);assert.ok(x.outcomes.some(o=>o.code===random.code));
  }
  assert.equal(drawResolution(weighted,null,()=>.249).code,code('w1'));
  assert.equal(drawResolution(weighted,null,()=>.25).code,code('w2'));
 });
 await check('M04 refus resolutions incoherentes et rollback',async()=>{
  const bad=dice('bad',[[],[]]);bad.outcomes[1].face=1;
  await req(resolution,'POST',bad,400);
  const unknown=fixed('unknown',['missing']);
  await req(resolution,'POST',unknown,400);
  await req(resolution+'/'+unknown.resolution.code,'GET',undefined,404);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM public.outcomes WHERE code=$1',[unknown.outcomes[0].code])).rows[0].n,0);
  const duplicate=fixed('duplicate',['hurt40','hurt40']);await req(resolution,'POST',duplicate,400);
  const invalidWeight={...weighted,resolution:{...weighted.resolution,code:code('bad_weight')},outcomes:[{code:code('bad_w'),weight:0}]};
  await req(resolution,'POST',invalidWeight,400);
  await req(resolution,'POST',{...fixed('bad_fixed',[]),outcomes:[{code:code('f1')},{code:code('f2')}]},400);
 });
 await check('M05 ordre partage retrait et protection FK',async()=>{
  const order=fixed('order',['hurt40','heal50']);await save(order);
  const copy=fixed('copy',['hurt40','heal50']);await save(copy);
  await req(ref('effects',code('hurt40')),'DELETE',undefined,409);
  await req(resolution+'/'+order.resolution.code,'PUT',order,409);
  const reversed=fixed('order',['heal50','hurt40']);await update(reversed);
  assert.deepEqual((await load(order)).outcomes[0].effects,reversed.outcomes[0].effects);
  assert.deepEqual((await load(copy)).outcomes[0].effects,copy.outcomes[0].effects);
  const omitted={...reversed,outcomes:[{code:reversed.outcomes[0].code}]};await update(omitted);
  assert.deepEqual((await load(order)).outcomes[0].effects,reversed.outcomes[0].effects);
  await update(fixed('order',[]));assert.deepEqual((await load(order)).outcomes[0].effects,[]);
  assert.ok((await req(ref('effects'))).some(e=>e.code===code('hurt40')));
 });
 await check('M06 modification atomique et codes stables',async()=>{
  const old=await load(brawl);
  const changed=structuredClone(old);changed.outcomes[0].effects=[code('missing')];
  await update(changed,400);assert.deepEqual(await load(brawl),old);
  const swapped=structuredClone(old);[swapped.outcomes[0],swapped.outcomes[1]]=[swapped.outcomes[1],swapped.outcomes[0]];
  [swapped.outcomes[0].face,swapped.outcomes[1].face]=[1,2];
  await update(swapped);assert.equal((await load(brawl)).outcomes[0].code,old.outcomes[1].code);
  await update(old);assert.deepEqual(await load(brawl),old);
  await req(ref('resolutions',brawl.resolution.code),'PUT',{...brawl.resolution,dice_sides:8},409,{'x-bb-confirm-shared':'yes'});
 });
 const before=await snapshot();
 await check('S01 six faces bagarre et potion',async()=>{
  const b=await load(brawl),p=await load(potion);
  const expected=[[60,2,10,3],[80,3,10,2],[90,4,10,0],[100,4,10,0],[100,4,11,0],[100,4,12,0]];
  for(let i=0;i<6;i++){
   const r=await simulate(b,init(),i);const s=r.after;
   assert.deepEqual([s.health,s.strength,s.reputation,s.active[0]?.remaining??0],expected[i]);
   assert.deepEqual(r.trace.map(t=>t.code),b.outcomes[i].effects);
   const q=await simulate(p,{...init(),health:30},i);
   assert.equal(q.after.health,[20,30,55,80,100,100][i]);
  }
 });
 await check('S02 ordre et trace avant apres',async()=>{
  const a=await simulate(fixed('draft_a',['hurt40','heal50']));
  const b=await simulate(fixed('draft_b',['heal50','hurt40']));
  assert.equal(a.after.health,100);assert.equal(b.after.health,60);
  assert.deepEqual(a.trace.map(t=>[t.before,t.after]),[[100,60],[60,100]]);
  assert.equal(a.before.health,100);
 });
 await check('S03 cumul soin et expiration',async()=>{
  let s=(await simulate(await load(brawl))).after;
  s=(await simulate(await load(potion),s,3)).after;assert.equal(s.health,100);assert.equal(s.strength,2);
  s=(await simulate(fixed('draft_boost',['boost']),s)).after;assert.equal(s.strength,5);
  for(const [remaining,force] of [[2,2],[1,2],[0,4]]){
   const p=await match(s);s=p.after;assert.equal(s.active[0]?.remaining??0,remaining);assert.equal(s.strength,force);
  }
  assert.equal(s.active.length,0);assert.equal(s.base_strength,4);
 });
 await check('S04 tresorerie et refus sans mutation',async()=>{
  const s=init();assert.equal((await simulate(await load(credit),s)).after.treasury,2500);
  await simulate(fixed('draft_debit',['hurt40','debit']),s,0,400);
  await simulate(fixed('draft_missing',['missing']),s,0,400);
  await simulate(brawl,{...s,health:101},0,400);
  assert.deepEqual(s,init());
 });
 await check('S05 isolation complete des simulations',async()=>assert.equal(await snapshot(),before,'Une table bb_test a changé pendant les simulations'));
 console.log('[MECH-Q] '+passed+'/12 controles : OK');
}catch(e){console.error('[MECH-Q] ECHEC '+stage+' : '+(e instanceof assert.AssertionError?e.message:'operation non confirmee'));process.exitCode=1;}
finally{if(web)await web.close();else if(db)await db.close();}
