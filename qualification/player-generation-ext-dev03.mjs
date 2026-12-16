import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm,writeFile,rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.GEN_EXT_CI!=='1')throw Error('Isolated CI only');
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


 const refs=JSON.parse(await readFile(new URL('../data/references/player_profiles.json',import.meta.url),'utf8')).profiles;
 assert.equal(refs.length,16);
 const hashes={human:'dfe7a985371c4da6968ab6fca3e80969c91af5bb538be81507be4644850c93ab',orc:'658ba2e1d96f5e74b43437434c8888b0fa8f08026156622df00bb3fef07a9007',elf:'3261f6e7773a92f5f3618f2572d388f38cd79da9a7ff56644086a55f23dad3e7',dwarf:'9e78e1c0cb2f45734fb2b6b4f2d1766ae9582ea97ec7f2fbc02e1110c380f866'};
 async function qualify(profile,mixed=false){
  const before=await count(), receipts=await count('player_generation_receipts');
  const draft=await call('preview',{race:profile.race,position:profile.position,quantity:mixed?2:1,malePercent:mixed?50:100});
  assert.equal(await count(),before);assert.equal(draft.batch.players.length,1,JSON.stringify(draft.batch.diagnostics));
  const p=draft.batch.players[0];assert.equal(p.profile_id,profile.id);assert.equal(p.race_id,profile.race);assert.equal(p.gender,'male');assert.equal(p.position_id,profile.position);
  for(const k of ['ma','st','ag','av','skills'])assert.deepEqual(p[k],profile[k]);
  assert.equal(p.value,profile.cost);assert.equal(p.portrait_config.provenance.catalogueSha256,hashes[profile.race]);assert.equal(p.portrait_config.generation.mode,'production');assert.equal(p.portrait_path,null);
  const v=draft.batch.compositions[p.id];assert.equal(v.width,512);assert.equal(v.height,512);assert.equal(v.mode,'RGBA');for(const k of ['pngSha256','pixelSha256','configSha256'])assert.match(v[k],/^[a-f0-9]{64}$/);
  assert.equal(draft.batch.diagnostics.length,mixed?1:0);
  if(mixed){assert.equal(draft.batch.diagnostics[0].gender,'female');assert.equal(draft.batch.diagnostics[0].code,'CATALOGUE_UNAVAILABLE');}
  const result=await call('confirm',{receipt:draft.receipt});assert.equal(result.quantity,1);assert.deepEqual(result.report,draft.receipt.report);
  assert.equal(await count(),before+1);assert.equal(await count('player_generation_receipts'),receipts+1);
  const {rows:[row]}=await owner.query('SELECT * FROM public.players WHERE id=$1',[p.id]);assert.equal(Object.keys(row).length,44);
  const {created_at,updated_at,...stored}=row;assert.ok(created_at instanceof Date&&updated_at instanceof Date);assert.deepEqual(stored,p);
  if(mixed){assert.equal((await owner.query('SELECT count(*)::int AS n FROM public.players WHERE id=$1',[draft.batch.diagnostics[0].id])).rows[0].n,0);}
  const replay=await call('confirm',{receipt:draft.receipt});assert.equal(replay.replayed,true);assert.equal(await count(),before+1);
  console.log('EXT profile PASS',profile.id,JSON.stringify(v));
  return draft.receipt;
 }
 let last;
 for(const p of refs.filter(p=>p.race!=='human'))last=await qualify(p,true);
 console.log('EXT-Q04 PASS 12 non-human profiles including 4 dwarf profiles');
 const before=await count(), receipts=await count('player_generation_receipts');
 const empty=await call('preview',{race:'dwarf',position:'runner',quantity:1,malePercent:0});
 assert.equal(empty.batch.players.length,0);assert.equal((await call('confirm',{receipt:empty.receipt})).quantity,0);assert.equal(await count(),before);assert.equal(await count('player_generation_receipts'),receipts);
 const rollback=await call('preview',{race:'orc',position:'lineman',quantity:2,malePercent:100});assert.equal(rollback.batch.players.length,2);
 await owner.query("ALTER TABLE public.players ADD CONSTRAINT ext_reject CHECK (id <> '"+rollback.receipt.ids[1]+"'::uuid)");
 try{await call('confirm',{receipt:rollback.receipt},409);assert.equal(await count(),before);assert.equal(await count('player_generation_receipts'),receipts);}finally{await owner.query('ALTER TABLE public.players DROP CONSTRAINT ext_reject');}
 await call('cancel',{id:rollback.batch.id});
 const stale=await call('preview',{race:'elf',position:'lineman',quantity:1,malePercent:100});
 const archive=new URL('../docs/architecture/por01/bundle/catalogue-'+hashes.elf+'.json',import.meta.url),hidden=new URL(archive.href+'.ci-hidden');
 await rename(archive,hidden);try{assert.equal((await call('confirm',{receipt:stale.receipt},409)).error,'REFERENCES_CHANGED');}finally{await rename(hidden,archive);}
 await call('cancel',{id:stale.batch.id});assert.equal(await count(),before);
 console.log('EXT-Q05 PASS partial lots, empty receipt, rollback, stale reference');
 await studio.close();studio=null;await start();
 assert.equal((await call('confirm',{receipt:last})).replayed,true);assert.equal(await count(),before);
 await qualify(refs.find(p=>p.id==='human_lineman'),true);
 assert.deepEqual((await owner.query('SELECT * FROM public.players WHERE id=$1',[sentinel.id])).rows[0],sentinel);
 console.log('EXT-Q06 PASS targeted human and durable receipt regression, sentinel unchanged');
}finally{try{if(studio)await studio.close();}finally{await owner.end();await rm(root,{recursive:true,force:true});}}
