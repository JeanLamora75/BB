import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDatabase} from '../../src/data-studio/database.mjs';
import {prepareCluster} from './postgres-config.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {startDataStudio} from './server.mjs';
let db,web,token,stage='initialisation',passed=0;
const check=async(id,fn)=>{stage=id;await fn();passed++;console.log('[RES-Q] '+id+' : OK');};
async function request(data,expected=200){
 const r=await fetch(web.url+'api/laboratory',{method:'POST',headers:{'Content-Type':'application/json','x-bb-token':token},body:JSON.stringify(data),signal:AbortSignal.timeout(60000)});
 const body=await r.json();assert.equal(r.status,expected,JSON.stringify({action:data.action,status:r.status,error:body.error}));return body;
}
const run=(prefix,action,params={},expected=200)=>request({prefix,action,...params},expected);
const read=p=>run(p,'view');
const create=async()=>{const p=(await request({action:'create'})).prefix;console.log('[RES-Q] session '+p);return p;};
const event=(p,face)=>run(p,'event',{face,date:'2026-01-01',force:true});
const match=(p,n)=>run(p,'validate',{match:n});
const consume=(p,face,expected=200)=>run(p,'consume',{face,requestId:randomUUID()},expected);
const withoutReadAt=s=>({...s,notifications:s.notifications.map(({read_at,...n})=>n)});
async function receipts(p){
 const {rows}=await db.query('SELECT i.quantity,i.consumption_receipts FROM public.sim_inventory i JOIN public.sim_teams t ON t.id=i.team_id WHERE t.code=$1',[p+'_team']);
 assert.equal(rows.length,1);return rows[0];
}
try{
 await prepareCluster({verifyOnly:true});await createPostgresRuntime().resume();
 db=await createDatabase('test');assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
 web=await startDataStudio({port:0,db});
 token=(await (await fetch(web.url+'api/config')).json()).token;
 const p=await create();
 await check('R01 Q01.3 expiration face 2',async()=>{
  let s=await event(p,2);assert.equal(s.state.health,80);assert.equal(s.strength,3);
  assert.deepEqual(s.state.active.map(x=>[x.delta,x.remaining]),[[-1,2]]);
  s=await match(p,1);assert.equal(s.strength,3);assert.equal(s.state.active[0].remaining,1);
  s=await match(p,2);assert.equal(s.strength,4);assert.deepEqual(s.state.active,[]);assert.equal(s.state.health,80);
 });
 const q=await create();
 await check('R02 Q01.4 connexions et etat complet',async()=>{
  await event(q,1);const before=await read(q);
  assert.equal(before.notifications.length,1);assert.equal(before.notifications[0].read_at,null);
  await run(q,'login');const once=await read(q);
  assert.ok(once.notifications[0].read_at);assert.deepEqual(withoutReadAt(once),withoutReadAt(before));
  await run(q,'login');assert.deepEqual(await read(q),once);
 });
 await check('R03 Q02.4 refus stock nul sans mutation',async()=>{
  await consume(q,2);await consume(q,2);const before=await read(q),r=await receipts(q);
  assert.equal(before.stock,0);await consume(q,4,400);
  assert.deepEqual(await read(q),before);assert.deepEqual(await receipts(q),r);
 });
 const z=await create();
 await check('R04 Q04.1 acceptation tardive refusee',async()=>{
  await match(z,1);const before=await read(z);
  assert.equal(before.matches[0].validated,true);assert.deepEqual(before.contracts,[]);
  await run(z,'accept',{match:1},400);assert.deepEqual(await read(z),before);
 });
 console.log('[RES-Q] '+passed+'/4 controles residuels : OK');
}catch(e){console.error('[RES-Q] ECHEC '+stage+' : '+(e instanceof assert.AssertionError?e.message:e.code??e.message));process.exitCode=1;}
finally{if(web)await web.close();else if(db)await db.close();}
