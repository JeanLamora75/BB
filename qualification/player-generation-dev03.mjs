import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.GEN_DEV03_CI!=='1')throw Error('Isolated CI only');
const owner=new pg.Pool({connectionString:process.env.GEN_DATABASE_URL});
const root=await mkdtemp(join(tmpdir(),'bb-gen03-'));
let app,studio,token;
const count=async(table='players')=>Number((await owner.query('SELECT count(*) FROM public.'+table)).rows[0].count);
async function start(){
 app=new pg.Pool({connectionString:process.env.GEN_APP_URL});
 const db={query:(sql,args)=>app.query(sql,args),transaction:fn=>withTransaction(app,fn),check:async()=>{const {rows:[v]}=await app.query('SELECT current_user AS role,current_database() AS database');assert.deepEqual(v,{role:'bb_test',database:'bb_test'});return v;},close:()=>app.end()};
 studio=await startDataStudio({port:0,db,portraitExperimental:false});
 token=(await (await fetch(new URL('/api/config',studio.url))).json()).token;
}
async function call(action,data,status=200){
 const response=await fetch(new URL('/api/players/generation/'+action,studio.url),{method:'POST',headers:{'Content-Type':'application/json','x-bb-token':token},body:JSON.stringify(data)});
 const value=await response.json();assert.equal(response.status,status,JSON.stringify(value));return value;
}
try{
 await owner.query("CREATE ROLE bb_app; CREATE ROLE bb_test LOGIN PASSWORD 'gen_app_only'");
 for(const name of ['schema.sql','qualification.sql','geography-v1.sql','places-v1.sql','players-v1.sql','player-generation-receipts-v1.sql'])await owner.query(await readFile(new URL('../data/schema/'+name,import.meta.url),'utf8'));
 await owner.query('GRANT USAGE ON SCHEMA public TO bb_test; GRANT SELECT,INSERT,UPDATE ON public.players TO bb_test; GRANT EXECUTE ON FUNCTION public.players_valid_skills(text[]) TO bb_test');
 await owner.query("INSERT INTO public.regions(id,reference_name,name_key) VALUES ('R01','Region','regions.r01.name'); INSERT INTO public.territories(id,region_id,name_key) VALUES ('T1','R01','territories.t1.name'); INSERT INTO public.destinations(id,territory_id,american_name,name_key,category) VALUES ('BB-D0001','T1','One','destinations.one.name','V')");
 const sentinel=(await owner.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value) VALUES ('Sentinel','human','lineman','male',24,6,3,3,8,0) RETURNING *")).rows[0];
 process.env.BB_PORTRAIT_CACHE_ROOT=join(root,'cache');process.env.BB_PORTRAIT_PYTHON='python';
 await start();
 const child=spawn('python',['qualification/player-generation-dev03.py',studio.url],{stdio:'inherit'});
 assert.equal(await new Promise((resolve,reject)=>{child.once('exit',resolve);child.once('error',reject);}),0);
 assert.equal(await count(),3);assert.equal(await count('player_generation_receipts'),1);
 const draft=await call('preview',{race:'human',position:'lineman',quantity:3,malePercent:50,confirmedMale:2});
 const expected={created:3,male:2,female:1,portraitsPending:3};
 assert.deepEqual(draft.receipt.report,expected);
 const confirmed=await call('confirm',{receipt:draft.receipt});
 assert.deepEqual(confirmed.report,expected);assert.equal(confirmed.replayed,false);
 const {rows:[actual]}=await owner.query("SELECT count(*)::int AS created,count(*) FILTER(WHERE gender='male')::int AS male,count(*) FILTER(WHERE gender='female')::int AS female,count(*) FILTER(WHERE portrait_config IS NULL AND portrait_path IS NULL)::int AS pending FROM public.players WHERE id=ANY($1::uuid[])",[draft.receipt.ids]);
 assert.deepEqual(actual,{created:3,male:2,female:1,pending:3});
 console.log('PASS CA50-P03 exact rounded report matches committed PostgreSQL rows');
 await app.query("UPDATE public.players SET gender='female' WHERE id=$1",[draft.batch.players.find(p=>p.gender==='male').id]);
 await studio.close();studio=null;await start();
 const replay=await call('confirm',{receipt:draft.receipt});assert.equal(replay.replayed,true);assert.deepEqual(replay.report,expected);
 const altered=structuredClone(draft.receipt);altered.report.male=1;altered.report.female=2;
 await call('confirm',{receipt:altered},403);
 const stripped=structuredClone(draft.receipt);delete stripped.report;await call('confirm',{receipt:stripped},403);
 assert.equal(await count(),6);assert.equal(await count('player_generation_receipts'),2);
 console.log('PASS CA50-P04 immutable authenticated report after restart and legitimate edit');
 // Historical v1 receipt compatibility: existing hash semantics, no invented summary.
 const legacy={id:randomUUID(),ids:[sentinel.id],digest:'a'.repeat(64),signature:randomBytes(32).toString('hex')};
 const hash=createHash('sha256').update(legacy.signature,'hex').digest('hex');
 await owner.query('INSERT INTO public.player_generation_receipts(id,token_hash,digest,player_ids) VALUES ($1,$2,$3,$4)',[legacy.id,hash,legacy.digest,legacy.ids]);
 const old=await call('confirm',{receipt:legacy});assert.equal(old.replayed,true);assert.equal(old.report,null);
 console.log('PASS CA50-P05 legacy receipt remains recoverable without invented counts');
 const failed=await call('preview',{race:'human',position:'lineman',quantity:1,malePercent:100});
 await owner.query("ALTER TABLE public.players ADD CONSTRAINT gen03_reject CHECK (id <> '"+failed.receipt.ids[0]+"'::uuid)");
 const error=await call('confirm',{receipt:failed.receipt},409);assert.equal(Object.hasOwn(error,'report'),false);
 assert.equal(await count(),6);assert.equal(await count('player_generation_receipts'),3);
 assert.deepEqual((await owner.query('SELECT * FROM public.players WHERE id=$1',[sentinel.id])).rows[0],sentinel);
 console.log('PASS CA50-P06 failed transaction produces no success report');
}finally{try{if(studio)await studio.close();}finally{await owner.end();await rm(root,{recursive:true,force:true});}}
