import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,writeFile,rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.GEN_R2_CI!=='1')throw Error('Isolated CI only');
const owner=new pg.Pool({connectionString:process.env.GEN_DATABASE_URL});
const root=await mkdtemp(join(tmpdir(),'bb-gen-r2-'));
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

 const baseline=await count();
 const denied=await fetch(new URL('/api/players/generation/preview',studio.url),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({race:'human',position:'lineman',quantity:1,malePercent:100})});
 assert.equal(denied.status,403);
 const child=spawn('python',['qualification/player-generation-r2.py',studio.url],{stdio:'inherit'});
 assert.equal(await new Promise((resolve,reject)=>{child.once('exit',resolve);child.once('error',reject);}),0);
 assert.equal(await count(),baseline+1);
 console.log('PASS R2-P01 Chromium partial creation and final report');
 const before=await count(),receiptsBefore=await count('player_generation_receipts');
 const draft=await call('preview',{race:'human',position:'lineman',quantity:3,malePercent:50,confirmedMale:2});
 assert.equal(draft.batch.players.length,2);
 assert.deepEqual(draft.batch.ratio,{male:2,female:1});
 assert.equal(draft.batch.diagnostics.length,1);
 assert.equal(draft.batch.diagnostics[0].gender,'female');
 assert.equal(draft.batch.diagnostics[0].code,'CATALOGUE_UNAVAILABLE');
 assert.equal(await count(),before);
 for(const p of draft.batch.players){
  assert.equal(p.gender,'male');assert.equal(p.portrait_config.generation.mode,'production');
  assert.equal(p.portrait_config.provenance.catalogueSha256,'dfe7a985371c4da6968ab6fca3e80969c91af5bb538be81507be4644850c93ab');
  const v=draft.batch.compositions[p.id];
  assert.equal(v.width,512);assert.equal(v.height,512);assert.equal(v.mode,'RGBA');
  assert.match(v.pngSha256,/^[a-f0-9]{64}$/);assert.match(v.pixelSha256,/^[a-f0-9]{64}$/);
 }
 const result=await call('confirm',{receipt:draft.receipt});
 assert.equal(result.quantity,2);assert.deepEqual(result.report,draft.receipt.report);
 assert.deepEqual([result.report.requested,result.report.created,result.report.excluded,result.report.requestedMale,result.report.requestedFemale,result.report.male,result.report.female],[3,2,1,2,1,2,0]);
 assert.equal(await count(),before+2);assert.equal(await count('player_generation_receipts'),receiptsBefore+1);
 for(const p of draft.batch.players){
  const {rows:[row]}=await owner.query('SELECT * FROM public.players WHERE id=$1',[p.id]);
  assert.ok(row.created_at instanceof Date);assert.ok(row.updated_at instanceof Date);
  assert.equal(Object.keys(row).length,44);
  const {created_at,updated_at,...stored}=row;
  assert.deepEqual(stored,p);
 }
 assert.equal((await owner.query('SELECT count(*)::int AS n FROM public.players WHERE id=$1',[draft.batch.diagnostics[0].id])).rows[0].n,0);
 console.log('PASS R2-P02 real V2 composition, 44 fields, exact admissible PostgreSQL and mixed ratio');
 const after=await count();
 await studio.close();studio=null;await start();
 const replay=await call('confirm',{receipt:draft.receipt});assert.equal(replay.replayed,true);assert.deepEqual(replay.report,result.report);
 const altered=structuredClone(draft.receipt);altered.report.diagnostics[0].code='NOT_HOMOLOGATED';await call('confirm',{receipt:altered},403);
 assert.equal(await count(),after);
 console.log('PASS R2-P03 durable partial receipt, tampering rejected, no duplicate');
 const female=await call('preview',{race:'human',position:'lineman',quantity:2,malePercent:0});
 assert.equal(female.batch.players.length,0);assert.equal(female.receipt.report.excluded,2);
 const emptyBefore=await count('player_generation_receipts');
 const empty=await call('confirm',{receipt:female.receipt});assert.equal(empty.quantity,0);assert.equal(empty.report.created,0);
 assert.equal((await call('confirm',{receipt:female.receipt})).replayed,true);
 assert.equal(await count(),after);assert.equal(await count('player_generation_receipts'),emptyBefore);
 const orc=await call('preview',{race:'orc',position:'lineman',quantity:1,malePercent:100});
 assert.equal(orc.batch.players.length,0);assert.equal(orc.batch.diagnostics[0].code,'NOT_HOMOLOGATED');await call('confirm',{receipt:orc.receipt});
 console.log('PASS R2-P04 unavailable female and candidate orc: zero players and no substitution');
 // Isolated fault injection only at the actual subprocess boundary for composition.
 const fake=join(root,'compose-failure.py');
 await writeFile(fake,"#!/usr/bin/env python3\nimport json,sys,subprocess\nraw=sys.stdin.read()\nif json.loads(raw).get('action')=='verify-composition': print(json.dumps({'ok':False,'code':'COMPOSITION_FAILED'}))\nelse: sys.exit(subprocess.run([sys.executable,*sys.argv[1:]],input=raw,text=True).returncode)\n",{mode:0o700});
 process.env.BB_PORTRAIT_PYTHON=fake;
 let failed;
 try{failed=await call('preview',{race:'human',position:'lineman',quantity:1,malePercent:100});}
 finally{process.env.BB_PORTRAIT_PYTHON='python';}
 assert.equal(failed.batch.players.length,0);assert.equal(failed.batch.diagnostics[0].code,'COMPOSITION_FAILED');
 await call('confirm',{receipt:failed.receipt});assert.equal(await count(),after);
 console.log('PASS R2-P05 controlled composition failure excluded from actual confirmation');
 const rollback=await call('preview',{race:'human',position:'lineman',quantity:2,malePercent:100});
 assert.equal(rollback.batch.players.length,2);
 await owner.query("ALTER TABLE public.players ADD CONSTRAINT gen_r2_reject CHECK (id <> '"+rollback.receipt.ids[1]+"'::uuid)");
 const error=await call('confirm',{receipt:rollback.receipt},409);assert.ok(!Object.hasOwn(error,'report'));
 assert.equal(await count(),after);assert.equal(await count('player_generation_receipts'),emptyBefore);
 await owner.query('ALTER TABLE public.players DROP CONSTRAINT gen_r2_reject');
 await call('cancel',{id:rollback.batch.id});
 console.log('PASS R2-P06 admissible sublot SQL rollback, no report or receipt');
 const stale=await call('preview',{race:'human',position:'lineman',quantity:1,malePercent:100});
 const archive=new URL('../docs/architecture/por01/bundle/catalogue-dfe7a985371c4da6968ab6fca3e80969c91af5bb538be81507be4644850c93ab.json',import.meta.url);
 const hidden=new URL(archive.href+'.ci-hidden');
 await rename(archive,hidden);
 try{assert.equal((await call('confirm',{receipt:stale.receipt},409)).error,'REFERENCES_CHANGED');}finally{await rename(hidden,archive);}
 assert.equal(await count(),after);await call('cancel',{id:stale.batch.id});
 console.log('PASS R2-P07 graphic reference unavailable at confirmation; no insertion');
 // Legacy report shapes and token hashes, not a replay of their historical campaigns.
 const legacy={id:randomUUID(),ids:[sentinel.id],digest:'a'.repeat(64),signature:randomBytes(32).toString('hex')};
 const hash=createHash('sha256').update(legacy.signature,'hex').digest('hex');
 await owner.query('INSERT INTO public.player_generation_receipts(id,token_hash,digest,player_ids) VALUES ($1,$2,$3,$4)',[legacy.id,hash,legacy.digest,legacy.ids]);
 assert.equal((await call('confirm',{receipt:legacy})).report,null);
 const older={...legacy,id:randomUUID(),signature:randomBytes(32).toString('hex'),report:{created:1,male:1,female:0,portraitsPending:1}};
 const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 await owner.query('INSERT INTO public.player_generation_receipts(id,token_hash,digest,player_ids) VALUES ($1,$2,$3,$4)',[older.id,createHash('sha256').update(JSON.stringify(canonical(older))).digest('hex'),older.digest,older.ids]);
 assert.deepEqual((await call('confirm',{receipt:older})).report,older.report);
 assert.deepEqual((await owner.query('SELECT * FROM public.players WHERE id=$1',[sentinel.id])).rows[0],sentinel);
 assert.equal(await count(),after);
 console.log('PASS R2-P08 legacy receipt compatibility, permissions and existing sentinel unchanged');
}finally{try{if(studio)await studio.close();}finally{await owner.end();await rm(root,{recursive:true,force:true});}}
