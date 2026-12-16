import {inspectPlayers,inspectPlayersPair,migratePlayers,migratePlayersOnClient} from './players-core.mjs';
// Only runs in the isolated CI PostgreSQL 18 service. Never targets a developer cluster.
import {inspectGenerationReceipts,migrateGenerationReceipts} from './generation-receipts-core.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {checkStartupPair,inspectSponsorsImages} from './sponsors-images-core.mjs';
if(process.env.BB_LAUNCHER_CI!=='1'||process.env.GITHUB_ACTIONS!=='true')throw Error('CI isolated fixture required');
const options={host:'127.0.0.1',port:55439,user:'bb_owner',password:'bb_launcher_ci_only'};
const factory=database=>new pg.Client({...options,database});
const admin=factory('postgres');await admin.connect();
try{
 const {rows:[r]}=await admin.query("SELECT current_setting('server_version_num')::int AS version,current_setting('data_directory') AS data");
 assert.ok(r.version>=180000&&r.version<190000);
 assert.ok(/^\/[a-zA-Z0-9_/.\-]+$/.test(r.data));
 await admin.query("COPY (SELECT 'bb-launcher-ci') TO '"+r.data+"/.bb-cluster-id'");
 await admin.query('CREATE ROLE bb_app');await admin.query('CREATE ROLE bb_test');
 for(const database of ['bb','bb_test'])await admin.query('CREATE DATABASE '+database+' OWNER bb_owner');
 const report=s=>console.log(s);
 assert.deepEqual(await checkStartupPair(factory,'bb-launcher-ci',{report}),['fresh','fresh']);
 assert.deepEqual(await inspectPlayersPair(factory,'bb-launcher-ci'),['fresh','fresh']);
 const sql=async name=>readFile(new URL('../../data/schema/'+name,import.meta.url),'utf8');
 for(const database of ['bb_test','bb']){
  const c=factory(database);await c.connect();
  try{
   await c.query(await sql('schema.sql'));
   if(database==='bb_test')await c.query(await sql('qualification.sql'));
   assert.equal(await inspectSponsorsImages(c,database,report),'ready');
   await c.query(await sql('geography-v1.sql'));
   assert.equal(await inspectSponsorsImages(c,database,report),'ready');
   await c.query(await sql('places-v1.sql'));
   assert.equal(await inspectSponsorsImages(c,database,report),'ready');
   await c.query('BEGIN');
   try{
    await c.query('CREATE TABLE public.bb_ci_unknown_fixture(id integer)');
    assert.equal(await inspectSponsorsImages(c,database,report),'incompatible');
   }finally{await c.query('ROLLBACK');}
   assert.equal(await inspectSponsorsImages(c,database,report),'ready');
  }finally{await c.end();}
 }
 assert.deepEqual(await checkStartupPair(factory,'bb-launcher-ci',{report}),['ready','ready']);
 assert.deepEqual(await inspectPlayersPair(factory,'bb-launcher-ci'),['legacy','legacy']);
 const sid='bb-launcher-ci';
 const c=factory('bb');await c.connect();
 try{
  await c.query("CREATE TABLE public.players(id integer)");
  assert.equal(await inspectPlayers(c,'bb'),'incompatible');
  await assert.rejects(migratePlayers(sid,factory));
  assert.deepEqual(await inspectPlayersPair(factory,sid),['legacy','incompatible']);
  await c.query("DROP TABLE public.players");
  await c.query("CREATE FUNCTION public.players_touch() RETURNS integer LANGUAGE sql AS 'SELECT 1'");
  await assert.rejects(migratePlayersOnClient(c,'bb',sid));
  assert.equal(await inspectPlayers(c,'bb'),'legacy');
  assert.equal((await c.query("SELECT to_regprocedure('public.players_valid_skills(text[])') AS f")).rows[0].f,null);
  await c.query("DROP FUNCTION public.players_touch()");
 }finally{await c.end();}
 assert.deepEqual(await migratePlayers(sid,factory),['created','created']);
 assert.deepEqual(await migratePlayers(sid,factory),['ready','ready']);
 for(const database of ['bb','bb_test']){
  const c=factory(database);await c.connect();
  try{
   assert.equal(await inspectPlayers(c,database),'ready');
   const {rows:[count]}=await c.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
   assert.equal(count.n,database==='bb'?20:31);
   const {rows:[cols]}=await c.query("SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema='public' AND table_name='players'");
   assert.equal(cols.n,44);
   const {rows:[idx]}=await c.query("SELECT count(*)::int AS n FROM pg_indexes WHERE schemaname='public' AND tablename='players'");
   assert.equal(idx.n,7);
   const role=database==='bb'?'bb_app':'bb_test';
   await c.query('SET ROLE '+role);
   const insert="INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value";
   const values=" VALUES('Test','human','lineman','x',20,6,3,3,8,0";
   const {rows:[p]}=await c.query(insert+")"+values+") RETURNING *");
   assert.equal(p.status,'active');assert.equal(p.player_type,'regular');assert.deepEqual(p.skills,[]);assert.equal(p.xp,0);assert.equal(p.is_captain,false);assert.equal(p.injury_until,null);
   const invalid=[['age','0'],['ma','0'],['value','-1'],['salary','-1'],['xp','-1'],['first_name',"''"],['last_name',"' '"],['status',"'unknown'"],['player_type',"'unknown'"],['skills',"ARRAY['a','a']"],['skills',"ARRAY[NULL::text]"],['portrait_config',"'[]'::jsonb"],['is_captain','true'],['birthplace_id',"'unknown'"]];
   for(const [field,value] of invalid)await assert.rejects(c.query('UPDATE public.players SET '+field+'='+value+' WHERE id=$1',[p.id]));
   await assert.rejects(c.query("UPDATE public.players SET id=gen_random_uuid() WHERE id=$1",[p.id]));
   await assert.rejects(c.query("UPDATE public.players SET created_at=created_at-interval '1 day' WHERE id=$1",[p.id]));
   await assert.rejects(c.query("DELETE FROM public.players WHERE id=$1",[p.id]),{code:'42501'});
   const {rows:[team]}=await c.query('SELECT gen_random_uuid() AS id');
   const {rows:[updated]}=await c.query("UPDATE public.players SET team_id=$2,is_captain=true,morale=-500,skills=ARRAY['unknown'],portrait_config='{}'::jsonb,updated_at='2000-01-01' WHERE id=$1 RETURNING *",[p.id,team.id]);
   assert.equal(updated.morale,-500);assert.ok(updated.updated_at>=p.updated_at);assert.deepEqual(updated.skills,['unknown']);
   await assert.rejects(c.query(insert+",team_id,is_captain)"+values+",$1,true)",[team.id]),{code:'23505'});
   await c.query('RESET ROLE');
   await c.query("INSERT INTO public.territories(id,name_key) VALUES('pl03_fixture','test.fixture')");
   await c.query("INSERT INTO public.destinations(id,territory_id,american_name,name_key,category) VALUES('pl03_fixture','pl03_fixture','Fixture','test.fixture','V')");
   await c.query("UPDATE public.players SET birthplace_id='pl03_fixture' WHERE id=$1",[p.id]);
   await assert.rejects(c.query("DELETE FROM public.destinations WHERE id='pl03_fixture'"),{code:'23001',constraint:'players_birthplace_fk'});
   assert.equal((await c.query("SELECT count(*)::int AS n FROM public.destinations WHERE id='pl03_fixture'")).rows[0].n,1);
   assert.equal(await migratePlayersOnClient(c,database,sid),'ready');
   assert.equal((await c.query("SELECT count(*)::int AS n FROM public.players")).rows[0].n,1);
   console.log('PASS PL03 '+database+': inventory '+count.n+', 44 fields, 7 indexes, constraints, permissions, replay and preserved row');
  }finally{await c.end();}
 }
 // The disposable pair must remain untouched until both approvals are present.
 const approval={backupVerified:true,authorized:true};
 const snapshots=new Map();
 for(const database of ['bb_test','bb']){
  const c=factory(database);await c.connect();
  try{
   assert.equal(await inspectGenerationReceipts(c,database),'absent');
   snapshots.set(database,(await c.query('SELECT * FROM public.players ORDER BY id')).rows);
  }finally{await c.end();}
 }
 await assert.rejects(migrateGenerationReceipts(factory,sid,{backupVerified:true}));
 await assert.rejects(migrateGenerationReceipts(factory,sid,{authorized:true}));
 const incompatible=factory('bb');await incompatible.connect();
 try{
  await incompatible.query('CREATE TABLE public.player_generation_receipts(id integer)');
  await assert.rejects(migrateGenerationReceipts(factory,sid,approval));
  const test=factory('bb_test');await test.connect();
  try{assert.equal(await inspectGenerationReceipts(test,'bb_test'),'absent');}finally{await test.end();}
  await incompatible.query('DROP TABLE public.player_generation_receipts');
 }finally{await incompatible.end();}
 assert.deepEqual(await migrateGenerationReceipts(factory,sid,approval),['ready','ready']);
 assert.deepEqual(await migrateGenerationReceipts(factory,sid,approval),['ready','ready']);
 for(const database of ['bb_test','bb']){
  const c=factory(database);await c.connect();
  try{
   assert.equal(await inspectGenerationReceipts(c,database),'ready');
   assert.deepEqual((await c.query('SELECT * FROM public.players ORDER BY id')).rows,snapshots.get(database));
   const role=database==='bb'?'bb_app':'bb_test';
   await c.query('SET ROLE '+role);
   const id='00000000-0000-4000-8000-000000000001';
   const player=snapshots.get(database)[0].id;
   await c.query('INSERT INTO public.player_generation_receipts(id,token_hash,digest,player_ids) VALUES($1,$2,$3,$4)',[id,'a'.repeat(64),'b'.repeat(64),[player]]);
   assert.equal((await c.query('SELECT count(*)::int AS n FROM public.player_generation_receipts')).rows[0].n,1);
   await assert.rejects(c.query('DELETE FROM public.player_generation_receipts'),{code:'42501'});
   await assert.rejects(c.query('UPDATE public.player_generation_receipts SET digest=$1',['c'.repeat(64)]),{code:'42501'});
   await c.query('RESET ROLE');
   await c.query('SET ROLE '+(database==='bb'?'bb_test':'bb_app'));
   await assert.rejects(c.query('SELECT * FROM public.player_generation_receipts'),{code:'42501'});
   await c.query('RESET ROLE');
  }finally{await c.end();}
 }
 assert.deepEqual(await migrateGenerationReceipts(factory,sid,approval),['ready','ready']);
 console.log('PASS GEN receipts: explicit approval, incompatible pair, replay, preserved players and role isolation');
 console.log('PASS PostgreSQL 18: fresh, legacy, incompatible, rollback, migration, replay and isolation');
}finally{await admin.end();}
