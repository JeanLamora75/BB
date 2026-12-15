import assert from 'node:assert/strict';
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
import {withGenerationReferenceLock} from '../src/data-studio/services/generation-reference-lock.mjs';
import {raceStore} from '../src/data-studio/services/races.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.GEN_RESIDUAL_CI!=='1')throw Error('Isolated CI only');
const owner=new pg.Pool({connectionString:process.env.GEN_DATABASE_URL});
const root=await mkdtemp(join(tmpdir(),'bb-gen-residual-'));
let app,studio;
const count=async(table='players')=>Number((await owner.query('SELECT count(*) FROM public.'+table)).rows[0].count);
const input={race:'human',position:'lineman',quantity:2,malePercent:50};
let token;
async function start(){
 app=new pg.Pool({connectionString:process.env.GEN_APP_URL});
 const db={query:(sql,args)=>app.query(sql,args),transaction:fn=>withTransaction(app,fn),check:async()=>{const {rows:[v]}=await app.query('SELECT current_user AS role,current_database() AS database');assert.deepEqual(v,{role:'bb_test',database:'bb_test'});return v;},close:()=>app.end()};
 studio=await startDataStudio({port:0,db,portraitExperimental:false});
 token=(await (await fetch(new URL('/api/config',studio.url))).json()).token;
}
async function raw(action,data,headers={'x-bb-token':token}){
 return fetch(new URL('/api/players/generation/'+action,studio.url),{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
}
async function call(action,data,status=200,headers){const response=await raw(action,data,headers);const value=await response.json();assert.equal(response.status,status,JSON.stringify(value));return value;}
async function changed(path,mutate,work){
 const original=await readFile(path);try{const data=JSON.parse(original);mutate(data);await writeFile(path,JSON.stringify(data));await work();}finally{await writeFile(path,original);}
}
try{
 await owner.query("CREATE ROLE bb_app; CREATE ROLE bb_test LOGIN PASSWORD 'gen_app_only'");
 for(const name of ['schema.sql','qualification.sql','geography-v1.sql','places-v1.sql','players-v1.sql','player-generation-receipts-v1.sql'])await owner.query(await readFile(new URL('../data/schema/'+name,import.meta.url),'utf8'));
 await owner.query('GRANT USAGE ON SCHEMA public TO bb_test; GRANT SELECT,INSERT,UPDATE ON public.players TO bb_test; GRANT EXECUTE ON FUNCTION public.players_valid_skills(text[]) TO bb_test');
 await owner.query("INSERT INTO public.regions(id,reference_name,name_key) VALUES ('R01','Region','regions.r01.name'); INSERT INTO public.territories(id,region_id,name_key) VALUES ('T1','R01','territories.t1.name'); INSERT INTO public.destinations(id,territory_id,american_name,name_key,category) VALUES ('BB-D0001','T1','One','destinations.one.name','V')");
 const sentinel=(await owner.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value) VALUES ('Sentinel','human','lineman','male',24,6,3,3,8,0) RETURNING *")).rows[0];
 process.env.BB_PORTRAIT_CACHE_ROOT=join(root,'cache');process.env.BB_PORTRAIT_PYTHON='python';
 await start();
 let preview=await call('preview',input);
 const replies=await Promise.all([call('confirm',{receipt:preview.receipt}),call('confirm',{receipt:preview.receipt})]);
 assert.equal(replies.filter(x=>x.replayed).length,1);assert.equal(await count(),3);assert.equal(await count('player_generation_receipts'),1);
 console.log('PASS R47-P01 concurrent confirmation');
 // Discard the response body after HTTP headers: server has committed before sending them.
 preview=await call('preview',input);const response=await raw('confirm',{receipt:preview.receipt});assert.equal(response.status,200);await response.body.cancel();assert.equal(await count(),5);
 console.log('PASS R47-P02 committed response body discarded');
 await studio.close();studio=null;await start();
 assert.equal((await call('confirm',{receipt:preview.receipt})).replayed,true);assert.equal(await count(),5);
 console.log('PASS R47-P03 restart and authenticated receipt recovery');
 await app.query('UPDATE public.players SET nickname=$1 WHERE id=$2',['Updated',preview.receipt.ids[0]]);
 assert.equal((await call('confirm',{receipt:preview.receipt})).replayed,true);assert.equal(await count(),5);
 console.log('PASS R47-P04 edited player independent receipt');
 preview=await call('preview',input);
 await owner.query("ALTER TABLE public.players ADD CONSTRAINT residual_reject CHECK (id <> '"+preview.receipt.ids[1]+"'::uuid)");
 await call('confirm',{receipt:preview.receipt},409);assert.equal(await count(),5);assert.equal(await count('player_generation_receipts'),2);
 await owner.query('ALTER TABLE public.players DROP CONSTRAINT residual_reject');await call('cancel',{id:preview.batch.id});
 console.log('PASS R47-P05 rollback no receipt');
 for(const [proof,path,mutate] of [
 ['P01','data/references/names/human.json',d=>{d.lastNames[0]+=' CI';}],
 ['P02','data/references/player_profiles.json',d=>{d.profiles.find(p=>p.id==='human_lineman').cost++;}],
 ['P03','data/references/races.json',d=>{d.races.find(r=>r.id==='human').morphology.male.height_cm.mean++;}]
 ]){
  preview=await call('preview',input);
  await changed(path,mutate,async()=>{await call('confirm',{receipt:preview.receipt},409);assert.equal(await count(),5);});
  await call('cancel',{id:preview.batch.id});console.log('PASS R48-'+proof+' changed reference refused');
 }
 // Native writer must queue behind the same process-wide lock used through confirmation COMMIT.
 const race=await raceStore.list(),morphology=structuredClone(race.races.find(r=>r.id==='human').morphology);
 let release,entered;const gate=new Promise(r=>release=r),ready=new Promise(r=>entered=r);
 const hold=withGenerationReferenceLock(async()=>{entered();await gate;});await ready;
 let completed=false;const writer=raceStore.change('human',{revision:race.revision,morphology}).then(()=>{completed=true;});
 try{await new Promise(r=>setTimeout(r,80));assert.equal(completed,false);}finally{release();}await hold;await writer;assert.equal(completed,true);
 // SQL destination writer cannot cross a SHARE lock.
 const client=await app.connect();try{await client.query('BEGIN');await client.query('LOCK TABLE public.destinations IN SHARE MODE');await assert.rejects(owner.query("DO $$ BEGIN SET LOCAL lock_timeout='100ms'; UPDATE public.destinations SET american_name='Changed' WHERE id='BB-D0001'; END $$"),e=>e.code==='55P03');await client.query('ROLLBACK');}finally{client.release();}
 console.log('PASS R48-P04 native writer and geographic locks');
 for(const action of ['catalogue','preview','cancel','confirm']){
  await call(action,{},403,{});await call(action,{},403,{'x-bb-token':'0'.repeat(64)});await call(action,{},403,{'x-bb-token':token,Origin:'https://example.invalid'});
 }
 const forged=structuredClone(replies[0]); // real receipt tampering tested below
 preview=await call('preview',input);const bad=structuredClone(preview.receipt);bad.signature='0'.repeat(64);await call('confirm',{receipt:bad},403);await call('cancel',{id:preview.batch.id});
 console.log('PASS R49-P01 all routes protected');
 assert.equal((await call('catalogue',{})).races.length,4);assert.deepEqual((await app.query('SELECT current_user AS role')).rows[0],{role:'bb_test'});
 console.log('PASS R49-P02 native application role');
 for(const sql of ['DELETE FROM public.players WHERE false','TRUNCATE public.players','UPDATE public.player_generation_receipts SET digest=digest','DELETE FROM public.player_generation_receipts WHERE false','TRUNCATE public.player_generation_receipts'])await assert.rejects(app.query(sql),e=>e.code==='42501');
 assert.deepEqual((await owner.query('SELECT * FROM public.players WHERE id=$1',[sentinel.id])).rows[0],sentinel);
 assert.equal(await count(),5);assert.equal(await count('player_generation_receipts'),2);
 console.log('PASS R49-P03 forbidden operations and sentinel');
}finally{try{if(studio)await studio.close();}finally{await owner.end();await rm(root,{recursive:true,force:true});}}
