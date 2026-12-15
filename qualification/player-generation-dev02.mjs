import assert from 'node:assert/strict';
import {readFile,mkdtemp,realpath,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.GEN_DEV02_CI!=='1')throw Error('Isolated CI only');
const pool=new pg.Pool({connectionString:process.env.GEN_DATABASE_URL});
const root=await realpath(await mkdtemp(join(tmpdir(),'bb-gen02-')));
let studio;
try{
 await pool.query('CREATE ROLE bb_app');await pool.query('CREATE ROLE bb_test');
 for(const name of ['schema.sql','qualification.sql','geography-v1.sql','places-v1.sql','players-v1.sql'])await pool.query(await readFile(new URL('../data/schema/'+name,import.meta.url),'utf8'));
 await pool.query("INSERT INTO public.regions(id,reference_name,name_key) VALUES ('R01','Region','regions.r01.name')");
 await pool.query("INSERT INTO public.territories(id,region_id,name_key) VALUES ('T1','R01','territories.t1.name'),('T2','R01','territories.t2.name')");
 await pool.query("INSERT INTO public.destinations(id,territory_id,american_name,name_key,category) VALUES ('BB-D0001','T1','One','destinations.one.name','V'),('BB-D0002','T2','Two','destinations.two.name','M')");
 const sentinel=(await pool.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value) VALUES ('Sentinel','human','lineman','male',24,6,3,3,8,0) RETURNING *")).rows[0];
 process.env.BB_PORTRAIT_CACHE_ROOT=join(root,'cache');process.env.BB_PORTRAIT_PYTHON='python';
 const db={query:(sql,args)=>pool.query(sql,args),transaction:fn=>withTransaction(pool,fn),check:async()=>({database:'bb_test',role:'bb_owner'}),close:()=>pool.end()};
 studio=await startDataStudio({port:0,db});
 if(process.env.GEN_DEV02_BROWSER_ONLY==='1'){
  await new Promise((ok,fail)=>{const child=spawn('python',['qualification/player-generation-dev02.py',studio.url],{stdio:'inherit'});child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('Browser exit '+code)));});
  assert.equal(Number((await pool.query('SELECT count(*) FROM public.players')).rows[0].count),3);
  assert.deepEqual((await pool.query('SELECT * FROM public.players WHERE id=$1',[sentinel.id])).rows[0],sentinel);
  console.log('PASS GEN02 browser-only persisted count and sentinel');
 }else{
 const {token}=await (await fetch(new URL('/api/config',studio.url))).json();
 const call=async(action,data,status=200,headers={'x-bb-token':token})=>{const response=await fetch(new URL('/api/players/generation/'+action,studio.url),{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});const result=await response.json();assert.equal(response.status,status,JSON.stringify(result));return result;};
 const count=async()=>Number((await pool.query('SELECT count(*) FROM public.players')).rows[0].count);
 await call('catalogue',{},403,{});await call('preview',{},403,{'x-bb-token':token,Origin:'https://example.invalid'});
 const c=await call('catalogue',{});assert.equal(c.races.length,4);assert.equal(c.profiles.length,12);
 const input={race:'human',position:'lineman',quantity:7,malePercent:50};
 for(const quantity of [0,-1,1.5,1001])await call('preview',{...input,quantity},400);
 await call('preview',input,400);await call('preview',{...input,race:'dwarf',confirmedMale:4},400);
 let draft=await call('preview',{...input,confirmedMale:4});assert.equal(await count(),1);
 assert.equal(draft.batch.players.filter(p=>p.gender==='male').length,4);
 await call('cancel',{id:draft.batch.id});await call('confirm',{receipt:draft.receipt},409);assert.equal(await count(),1);
 const first=await call('preview',{...input,quantity:2,malePercent:100});assert.ok(first.batch.players.every(p=>p.gender==='male'));
 draft=await call('preview',{...input,quantity:2,malePercent:0});assert.ok(draft.batch.players.every(p=>p.gender==='female'));
 await call('confirm',{receipt:first.receipt},409);assert.equal(await count(),1);
 await pool.query("INSERT INTO public.destinations(id,territory_id,american_name,name_key,category) VALUES ('BB-D0003','T2','Three','destinations.three.name','P')");
 await call('confirm',{receipt:draft.receipt},409);assert.equal(await count(),1);await call('cancel',{id:draft.batch.id});
 console.log('PASS GEN02 catalogue ratio exact, preview cancel redraw and obsolete destination revision');
 draft=await call('preview',{...input,confirmedMale:4});
 const altered=structuredClone(draft.receipt);altered.digest='0'.repeat(64);await call('confirm',{receipt:altered},403);
 // Force failure on the second INSERT and verify the first is rolled back.
 const rejected=draft.batch.players[1].id;
 await pool.query("ALTER TABLE public.players ADD CONSTRAINT gen_test_reject CHECK (id <> '"+rejected+"'::uuid)");
 await call('confirm',{receipt:draft.receipt},409);assert.equal(await count(),1);
 await pool.query('ALTER TABLE public.players DROP CONSTRAINT gen_test_reject');
 await call('confirm',{receipt:draft.receipt});assert.equal(await count(),8);
 await call('confirm',{receipt:draft.receipt});assert.equal(await count(),8);
 const persisted=(await pool.query('SELECT * FROM public.players WHERE id=ANY($1::uuid[])',[draft.receipt.ids])).rows;
 for(const p of draft.batch.players){const row=persisted.find(x=>x.id===p.id);assert.equal(Object.keys(row).length,44);assert.ok(row.created_at instanceof Date);assert.deepEqual(row.created_at,row.updated_at);for(const [k,v] of Object.entries(p))assert.deepEqual(row[k],v,k);assert.ok(['BB-D0001','BB-D0002','BB-D0003'].includes(row.birthplace_id));}
 assert.deepEqual((await pool.query('SELECT * FROM public.players WHERE id=$1',[sentinel.id])).rows[0],sentinel);
 console.log('PASS GEN02 PostgreSQL exact 44 fields, rollback, replay, authorization and existing row');
 await new Promise((ok,fail)=>{const child=spawn('python',['qualification/player-generation-dev02.py',studio.url],{stdio:'inherit'});child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('Browser exit '+code)));});
 assert.equal(await count(),10);
 }
}finally{try{if(studio)await studio.close();else await pool.end();}finally{await rm(root,{recursive:true,force:true});}}
