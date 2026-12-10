import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createDatabase} from '../../src/data-studio/database.mjs';
import {prepareCluster} from './postgres-config.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {startDataStudio} from './server.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
let db,web,token,stage='initialisation',passed=0;
const check=async(id,fn)=>{stage=id;await fn();passed++;console.log('[LAB-Q] '+id+' : OK');};
const id=()=>randomUUID();
async function request(data,expected=200,override=token){
 const r=await fetch(web.url+'api/laboratory',{method:'POST',headers:{'Content-Type':'application/json','x-bb-token':override},body:JSON.stringify(data),signal:AbortSignal.timeout(60000)});
 const body=await r.json();assert.equal(r.status,expected,JSON.stringify({action:data.action,status:r.status,error:body.error}));return body;
}
const create=async()=> (await request({action:'create'})).prefix;
const run=(prefix,action,params={},expected=200)=>request({prefix,action,...params},expected);
const event=(p,face=1,date='2026-01-01',force=true)=>run(p,'event',{face,date,force});
const consume=(p,face,requestId=id(),expected=200)=>run(p,'consume',{face,requestId},expected);
const fact=(p,factKey,homologated=true)=>run(p,'fact',{match:1,factKey,homologated});
const match=(p,n)=>run(p,'validate',{match:n});
const accept=p=>run(p,'accept',{match:1});
const read=p=>run(p,'view');
const restartTime=async()=> (await db.query('SELECT pg_postmaster_start_time()::text AS started')).rows[0].started;
const marker='lab_qualification_restart';
try{
 const verify=process.argv[2]==='--verify';
 if(!verify)await check('U01 tests unitaires',async()=>{const t=spawnSync(process.execPath,['--test','tests/data-studio/events.test.mjs','tests/data-studio/objectives.test.mjs','tests/data-studio/items.test.mjs'],{cwd:root,stdio:'inherit',windowsHide:true,timeout:120000});assert.equal(t.status,0);});
 stage='identite bb_test';await prepareCluster({verifyOnly:true});await createPostgresRuntime().resume();
 db=await createDatabase('test');assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
 web=await startDataStudio({port:0,db});
 token=(await (await fetch(web.url+'api/config')).json()).token;
 if(verify){
  const p=process.argv[3];assert.match(p,/^lab_[a-f0-9]{32}$/);
  await check('P01 redemarrage et reprise',async()=>{
   const {rows}=await db.query('SELECT fact_key FROM public.sim_match_facts f JOIN public.sim_matches m ON m.id=f.match_id WHERE m.code=$1 AND f.metric=$2',[p+'_match',marker]);
   assert.equal(rows.length,1);assert.notEqual(rows[0].fact_key,await restartTime());
   const s=await read(p);assert.deepEqual([s.state.health,s.strength,s.stock,s.state.treasury],[100,4,0,2500]);
   assert.equal(s.talisman.outcome,p+'_talisman_6');assert.equal(s.talisman.equipped,false);assert.equal(s.contracts[0].settled,true);
   const receipt=(await db.query('SELECT consumption_receipts FROM public.sim_inventory i JOIN public.sim_teams t ON t.id=i.team_id WHERE t.code=$1',[p+'_team'])).rows[0].consumption_receipts;
   const [key,value]=Object.entries(receipt)[0];assert.equal((await consume(p,value.face,key)).stock,0);
   assert.equal((await event(p)).reason,'already_evaluated');assert.equal((await match(p,1)).state.treasury,2500);
   assert.deepEqual(await read(p),s);
  });
  console.log('[LAB-Q] Qualification persistante : OK '+p);
 }else{
 await check('L01 isolation et securite',async()=>{await request({action:'create'},403,'invalid');const {rows}=await db.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");assert.equal(rows[0].n,22);});
 await check('Q01.1 eligibilite carence et evaluation quotidienne',async()=>{
  const p=await create();
  await db.query('UPDATE public.sim_characters SET in_match=true WHERE code=$1',[p+'_character']);
  assert.equal((await event(p)).reason,'condition');
  await db.query('UPDATE public.sim_characters SET in_match=false WHERE code=$1',[p+'_character']);
  await db.query('UPDATE public.events SET probability=0 WHERE code=$1',[p+'_event']);
  assert.equal((await event(p,1,'2026-01-01',false)).reason,'probability');
  assert.equal((await event(p)).reason,'already_evaluated');
  const hit=await event(p,1,'2026-01-02');assert.equal(hit.state.health,60);
  assert.equal((await event(p,1,'2026-01-08')).reason,'cooldown');
  assert.equal((await event(p,4,'2026-01-09')).reason,'occurred');
 });
 await check('Q01.2 six faces',async()=>{for(let i=1;i<=6;i++){const p=await create(),s=await event(p,i);assert.deepEqual([s.state.health,s.strength,s.state.reputation],[ [60,2,10],[80,3,10],[90,4,10],[100,4,10],[100,4,11],[100,4,12] ][i-1]);}});
 await check('Q02.1-4 six faces stock bornes et rejeu',async()=>{for(let i=1;i<=6;i++){const p=await create();await event(p);const k=id(),s=await consume(p,i,k);assert.equal(s.stock,1);assert.equal(s.state.health,[50,60,85,100,100,100][i-1]);assert.equal((await consume(p,i,k)).stock,1);await consume(p,i,id());await consume(p,i,id(),400);assert.equal((await read(p)).stock,0);}});
 await check('Q03.1-4 six faces retrait reequipement cumul',async()=>{for(let i=1;i<=6;i++){const p=await create();await event(p);let s=await run(p,'equip',{face:i});assert.equal(s.strength,i-1);assert.equal((await run(p,'unequip')).strength,2);s=await run(p,'equip',{face:i===6?1:6});assert.equal(s.talisman.outcome,p+'_talisman_'+i);assert.equal(s.strength,i-1);assert.equal((await run(p,'equip')).strength,i-1);}});
 await check('Q04.1-4 acceptation faits et paliers',async()=>{for(let n=0;n<=2;n++){const p=await create();await run(p,'fact',{match:1,factKey:'premature',homologated:true},400);await accept(p);await fact(p,'ignored',false);for(let i=0;i<n;i++){await fact(p,'fact_'+i);await fact(p,'fact_'+i);}const s=await match(p,1);assert.equal(s.contracts[0].progress,n);assert.equal(s.state.treasury,1000+[0,500,1500][n]);assert.equal((await match(p,1)).state.treasury,s.state.treasury);}});
 const p=await create();console.log('[LAB-Q] Session integree '+p);
 await check('C01 concurrence occurrence et notifications',async()=>{await Promise.all([event(p),event(p),event(p)]);const s=await read(p);assert.equal(s.state.health,60);assert.equal(s.notifications.length,1);await Promise.all([run(p,'login'),run(p,'login')]);assert.equal((await read(p)).state.health,60);});
 await check('C02 concurrence consommation et idempotence',async()=>{const k=id();await Promise.all([consume(p,4,k),consume(p,4,k),consume(p,4,k)]);let s=await read(p);assert.equal(s.stock,1);assert.equal(s.state.health,100);await consume(p,1,k,400);const outcomes=await Promise.allSettled([consume(p,2,id()),consume(p,2,id())]);assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);s=await read(p);assert.equal(s.stock,0);assert.equal(s.state.health,100);});
 await check('C03 concurrence equipement contributions et reglement',async()=>{await Promise.all([run(p,'equip',{face:6}),run(p,'equip',{face:6})]);assert.equal((await read(p)).strength,5);await run(p,'unequip');await run(p,'equip',{face:1});await Promise.all([accept(p),accept(p)]);await Promise.all([fact(p,'a'),fact(p,'a'),fact(p,'b')]);await Promise.all([match(p,1),match(p,1),match(p,1)]);const s=await read(p);assert.equal(s.state.treasury,2500);assert.equal(s.contracts[0].progress,2);assert.equal(s.state.active[0].remaining,2);});
 await check('Q01.3 expiration et parcours commun',async()=>{await match(p,2);assert.equal((await read(p)).state.active[0].remaining,1);await match(p,3);assert.equal((await read(p)).strength,7);assert.equal((await run(p,'unequip')).strength,4);});
 await check('P00 preuve avant redemarrage',async()=>{await db.query('INSERT INTO public.sim_match_facts(match_id,fact_key,metric,amount,homologated) SELECT id,$2,$3,1,false FROM public.sim_matches WHERE code=$1',[p+'_match',await restartTime(),marker]);});
 console.log('[LAB-Q] '+passed+'/11 groupes phase 1 : OK');
 console.log('Redemarrer PostgreSQL puis : node scripts/data-studio/qualify-laboratory.mjs --verify '+p);
 }
}catch(e){console.error('[LAB-Q] ECHEC '+stage+' : '+(e instanceof assert.AssertionError?e.message:'operation non confirmee')+(e.code?' ('+e.code+')':''));process.exitCode=1;}
finally{if(web)await web.close();else if(db)await db.close();}
