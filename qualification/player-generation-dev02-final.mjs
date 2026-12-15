import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import pg from 'pg';
import {withTransaction} from '../src/data-studio/transaction.mjs';
import {createPlayerGenerationSession} from '../src/data-studio/services/player-generation-session.mjs';
import {raceStore} from '../src/data-studio/services/races.mjs';
import {inspectGenerationReceipts,migrateGenerationReceipts} from '../scripts/data-studio/generation-receipts-core.mjs';
import {inspectSponsorsImages} from '../scripts/data-studio/sponsors-images-core.mjs';
import {inspectPlayers} from '../scripts/data-studio/players-core.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.GEN_FINAL_CI!=='1')throw Error('Isolated CI only');
const owner=new pg.Pool({connectionString:process.env.GEN_DATABASE_URL});
const factory=database=>new pg.Client({connectionString:process.env.GEN_DATABASE_URL.replace(/\/bb_test$/, '/'+database)});
const root=await mkdtemp(join(tmpdir(),'bb-gen-final-'));
let app,child,control;
const input={race:'human',position:'lineman',quantity:2,malePercent:50};
const count=async(table='players')=>Number((await owner.query('SELECT count(*) FROM public.'+table)).rows[0].count);
const waitExit=c=>new Promise((resolve,reject)=>{if(c.exitCode!==null)return resolve(c.exitCode);c.once('exit',resolve);c.once('error',reject);});
async function stopChild(){if(child){const c=child;child=null;const done=waitExit(c);c.kill('SIGTERM');assert.equal(await done,0);}}
async function startChild(port){
 const c=spawn(process.execPath,['qualification/player-generation-dev02-final-child.mjs',String(port)],{stdio:['ignore','pipe','inherit']});child=c;
 return new Promise((resolve,reject)=>{let buf='';const timer=setTimeout(()=>reject(Error('Child readiness timeout')),30000);c.stdout.on('data',chunk=>{buf+=chunk;const m=buf.match(/READY (\d+) (http:\/\/[^\s]+)/);if(m){clearTimeout(timer);resolve({pid:Number(m[1]),url:m[2]});}});c.once('exit',code=>{clearTimeout(timer);reject(Error('Child exited '+code));});c.once('error',reject);});
}
try{
 await owner.query("CREATE ROLE bb_app LOGIN PASSWORD 'gen_app_only'; CREATE ROLE bb_test LOGIN PASSWORD 'gen_app_only'");
 await owner.query('CREATE DATABASE bb OWNER bb_owner');
 // Isolated CI cluster identity marker, using owner-only server filesystem function.
 const {rows:[cluster]}=await owner.query("SELECT current_setting('data_directory') AS directory");
 const marker=cluster.directory.replace(/\/$/,'')+'/.bb-cluster-id';
 assert.ok(marker.startsWith('/'),'Expected absolute Linux CI cluster path');
 await owner.query("COPY (SELECT 'gen-final-ci') TO '"+marker.replaceAll("'","''")+"'");
 assert.equal((await owner.query("SELECT btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id")).rows[0].id,'gen-final-ci');
 for(const database of ['bb_test','bb']){
  const c=factory(database);try{await c.connect();
   for(const name of ['schema.sql',...(database==='bb_test'?['qualification.sql']:[]),'geography-v1.sql','places-v1.sql','sponsors-images-v1.sql','players-v1.sql'])await c.query(await readFile(new URL('../data/schema/'+name,import.meta.url),'utf8'));
   const role=database==='bb'?'bb_app':'bb_test';
   await c.query('GRANT USAGE ON SCHEMA public TO '+role+'; GRANT SELECT,INSERT,UPDATE ON public.players TO '+role+'; GRANT EXECUTE ON FUNCTION public.players_valid_skills(text[]) TO '+role);
   assert.equal(await inspectPlayers(c,database),'ready');
  }finally{await c.end();}
 }
 await owner.query("INSERT INTO public.regions(id,reference_name,name_key) VALUES ('R01','Region','regions.r01.name'); INSERT INTO public.territories(id,region_id,name_key) VALUES ('T1','R01','territories.t1.name'); INSERT INTO public.destinations(id,territory_id,american_name,name_key,category) VALUES ('BB-D0001','T1','One','destinations.one.name','V')");
 const sentinel=(await owner.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value) VALUES ('Sentinel','human','lineman','male',24,6,3,3,8,0) RETURNING *")).rows[0];
 app=new pg.Pool({connectionString:process.env.GEN_APP_URL});
 const db={query:(sql,args)=>app.query(sql,args),transaction:fn=>withTransaction(app,fn)};
 const missing=createPlayerGenerationSession(db);const pending=await missing('preview',input);
 await assert.rejects(missing('confirm',{receipt:pending.receipt}),e=>e.message==='GENERATION_MIGRATION_REQUIRED');assert.equal(await count(),1);
 await assert.rejects(migrateGenerationReceipts(factory,'gen-final-ci',{backupVerified:true}),/GO/);
 await assert.rejects(migrateGenerationReceipts(factory,'wrong',{backupVerified:true,authorized:true}));
 assert.equal(await inspectGenerationReceipts(owner,'bb_test'),'absent');
 // Qualification-only authorization, no production approval. A dump/restore proof is separate.
 await migrateGenerationReceipts(factory,'gen-final-ci',{backupVerified:true,authorized:true});
 for(const database of ['bb_test','bb']){
  const c=factory(database);try{await c.connect();assert.equal(await inspectGenerationReceipts(c,database),'ready');assert.equal(await inspectPlayers(c,database),'ready');
   await c.query('CREATE TABLE public.gen_unknown(id int)');assert.equal(await inspectSponsorsImages(c,database),'incompatible');await c.query('DROP TABLE public.gen_unknown');
   await c.query('BEGIN');await c.query('ALTER TABLE public.player_generation_receipts DROP CONSTRAINT player_generation_receipts_digest_check');assert.equal(await inspectGenerationReceipts(c,database),'incompatible');await c.query('ROLLBACK');
   await c.query('BEGIN');await c.query('GRANT UPDATE ON public.player_generation_receipts TO '+(database==='bb'?'bb_app':'bb_test'));assert.equal(await inspectGenerationReceipts(c,database),'incompatible');await c.query('ROLLBACK');
   assert.equal(await inspectGenerationReceipts(c,database),'ready');
  }finally{await c.end();}
 }
 console.log('PASS RES03 isolated migration pair, identity, authorization, strict inventory and ACL');
 process.env.BB_PORTRAIT_CACHE_ROOT=join(root,'cache');process.env.BB_PORTRAIT_PYTHON='python';
 // Actual confirmation transaction paused immediately before COMMIT via the existing db injection seam.
 let entered,release;const ready=new Promise(r=>entered=r),gate=new Promise(r=>release=r);
 const coordinated=createPlayerGenerationSession({...db,transaction:fn=>withTransaction(app,async c=>{const value=await fn(c);entered();await gate;return value;})});
 const draft=await coordinated('preview',input);const confirmation=coordinated('confirm',{receipt:draft.receipt});await Promise.race([ready,confirmation.then(()=>{throw Error('Commit barrier not reached');})]);
 const catalogue=await raceStore.list(),morphology=structuredClone(catalogue.races.find(r=>r.id==='human').morphology);morphology.male.height_cm.mean++;
 let raceDone=false,geoDone=false;const raceWrite=raceStore.change('human',{revision:catalogue.revision,morphology}).then(()=>{raceDone=true;});
 const geoClient=await owner.connect();let geoWrite;
 try{
  await geoClient.query('BEGIN');const {rows:[backend]}=await geoClient.query('SELECT pg_backend_pid() AS pid');
  geoWrite=geoClient.query("UPDATE public.destinations SET american_name='After commit' WHERE id='BB-D0001'").then(()=>{geoDone=true;});
  let blocked=false;for(let i=0;i<100;i++){const {rows:[x]}=await owner.query("SELECT wait_event_type FROM pg_stat_activity WHERE pid=$1",[backend.pid]);if(x?.wait_event_type==='Lock'){blocked=true;break;}await new Promise(r=>setTimeout(r,20));}
  assert.equal(blocked,true);assert.equal(raceDone,false);assert.equal(geoDone,false);assert.equal(await count(),1);assert.equal(await count('player_generation_receipts'),0);
 }finally{release();await confirmation;await raceWrite;await geoWrite;await geoClient.query('COMMIT');geoClient.release();}
 assert.equal(raceDone,true);assert.equal(geoDone,true);assert.equal(await count(),3);assert.equal(await count('player_generation_receipts'),1);
 // Restore reference bytes through native writer so the CI checkout is not left modified.
 const current=await raceStore.list();await raceStore.change('human',{revision:current.revision,morphology:catalogue.races.find(r=>r.id==='human').morphology});
 console.log('PASS RES02 actual confirmation blocked native writer and SQL writer through COMMIT');
 let running=await startChild(0);const port=Number(new URL(running.url).port);
 control=createServer(async(req,res)=>{try{
  let data;
  if(req.url==='/restart'){const old=running.pid;await stopChild();running=await startChild(port);data={old,new:running.pid};}
  else if(req.url==='/committed'){assert.equal(await count(),5);assert.equal(await count('player_generation_receipts'),2);const {rows:[row]}=await owner.query('SELECT player_ids FROM public.player_generation_receipts WHERE id<>$1',[draft.receipt.id]);data={ids:row.player_ids};}
  else throw Error('Unknown control');
  res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(data));
 }catch(e){res.writeHead(500);res.end(String(e));}});
 await new Promise(r=>control.listen(0,'127.0.0.1',r));
 const browser=spawn('python',['qualification/player-generation-dev02-final.py',running.url,'http://127.0.0.1:'+control.address().port],{stdio:'inherit'});
 assert.equal(await waitExit(browser),0);assert.deepEqual((await owner.query('SELECT * FROM public.players WHERE id=$1',[sentinel.id])).rows[0],sentinel);
 assert.equal(await count(),5);assert.equal(await count('player_generation_receipts'),2);
}finally{if(control)await new Promise(r=>control.close(r));try{await stopChild();}finally{if(app)await app.end();await owner.end();await rm(root,{recursive:true,force:true});}}
