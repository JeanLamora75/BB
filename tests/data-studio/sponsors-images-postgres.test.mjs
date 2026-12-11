import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {applySchema,tablesFor} from '../../scripts/data-studio/schema-core.mjs';
import {inspectSponsorsImages,migrateSponsorsImagesOnClient,checkStartupPair} from '../../scripts/data-studio/sponsors-images-core.mjs';

const enabled=process.env.BB_MIGRATION_ISOLATED==='ci-disposable';
const schema=await readFile(new URL('../../data/schema/schema.sql',import.meta.url),'utf8');
const qualification=await readFile(new URL('../../data/schema/qualification.sql',import.meta.url),'utf8');
const domain=await readFile(new URL('../../data/schema/domain-v2.sql',import.meta.url),'utf8');
const labDomain=await readFile(new URL('../../data/schema/lab-v2.sql',import.meta.url),'utf8');
const oldColumns={items:['code','name_key','kind','resolution_code','price','created_at'],sponsors:['code','name_key','created_at']};
const fingerprint=async c=>{
 const parts=[];
 for(const t of ['items','sponsors','objectives','objective_rewards','resolutions','effects','outcomes','outcome_effects']){
  const cols=oldColumns[t]?.join(',')??'*';
  const {rows}=await c.query('SELECT '+cols+' FROM public.'+t+' ORDER BY 1,2');
  parts.push([t,rows]);
 }
 return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
};
test('PostgreSQL disposable cluster: fresh install, legacy preservation, replay, rollback, constraints and restart',{skip:!enabled,timeout:180000},async()=>{
 const url=new URL(process.env.BB_MIGRATION_TEST_URL??'');
 if(!['127.0.0.1','localhost'].includes(url.hostname)||url.pathname!=='/postgres'||url.username!=='postgres'||!url.port||url.port==='55433')throw Error('cluster de test explicite requis');
 const {Client}=(await import('pg')).default;
 const admin=new Client({connectionString:url.href});
 await admin.connect();
 const make=(database,user='bb_owner')=>new Client({host:url.hostname,port:Number(url.port),database,user,password:'fixture-only-123',ssl:false});
 try{
  const {rows}=await admin.query("SELECT (SELECT count(*) FROM pg_database WHERE datname IN ('bb','bb_test')) AS dbs,(SELECT count(*) FROM pg_roles WHERE rolname IN ('bb_owner','bb_app','bb_test')) AS roles");
  assert.deepEqual(rows[0],{dbs:'0',roles:'0'},'refuse any pre-existing BB cluster');
  await admin.query("CREATE ROLE bb_owner LOGIN SUPERUSER PASSWORD 'fixture-only-123'; CREATE ROLE bb_app LOGIN PASSWORD 'fixture-only-123'; CREATE ROLE bb_test LOGIN PASSWORD 'fixture-only-123'");
  const {rows:[{data_directory}]}=await admin.query('SHOW data_directory');
  const {rows:[{server_version}]}=await admin.query('SHOW server_version');
  console.log('PostgreSQL '+server_version+' ; cluster jetable');
  assert.match(data_directory,/^\/[a-zA-Z0-9_/.\-]+$/);
  await admin.query("COPY (SELECT 'ci-disposable') TO '"+data_directory+"/.bb-cluster-id'");
  for(const database of ['bb','bb_test'])await admin.query('CREATE DATABASE '+database+' OWNER bb_owner');
  assert.deepEqual(await checkStartupPair(make,'ci-disposable'),['fresh','fresh']);
  // First qualify fresh bootstrap in both databases. Then recreate only the explicitly disposable fixtures.
  const baseline=await readFile(process.env.BB_MIGRATION_LEGACY_SQL,'utf8');
  assert.doesNotMatch(baseline,/\bicon_file\b/);
  for(const [database,role] of [['bb','bb_app'],['bb_test','bb_test']]){
   const c=make(database);await c.connect();
   try{
    await applySchema(c,schema,database,role,'ci-disposable',database==='bb_test'?qualification:'');
    assert.equal(await inspectSponsorsImages(c,database),'ready');
   }finally{await c.end();}
  }
  assert.deepEqual(await checkStartupPair(make,'ci-disposable'),['ready','ready']);
  // Only test-created databases in the guarded disposable cluster are removed.
  for(const database of ['bb','bb_test']){
   await admin.query('DROP DATABASE '+database);
   await admin.query('CREATE DATABASE '+database+' OWNER bb_owner');
  }
  for(const [database,role] of [['bb','bb_app'],['bb_test','bb_test']]){
   const c=make(database);await c.connect();
   try{
    await applySchema(c,baseline,database,role,'ci-disposable',database==='bb_test'?qualification:'');
    assert.equal(await inspectSponsorsImages(c,database),'legacy');
    await c.query("INSERT INTO resolutions(code,method) VALUES ('fixture_resolution','fixed'); INSERT INTO outcomes(code,resolution_code,sort_order) VALUES ('fixture_outcome','fixture_resolution',0); INSERT INTO effects(code,type,target,value) VALUES ('fixture_effect','treasury_delta','team',4); INSERT INTO outcome_effects VALUES ('fixture_outcome','fixture_effect',0); INSERT INTO items(code,name_key,kind,resolution_code,price) VALUES ('fixture_item','item.fixture','consumable','fixture_resolution',12); INSERT INTO sponsors(code,name_key) VALUES ('fixture_sponsor','sponsor.fixture'); INSERT INTO objectives(code,sponsor_code,name_key,metric,scope,reward_policy) VALUES ('fixture_objective','fixture_sponsor','objective.fixture','wins','team','best_tier'); INSERT INTO objective_rewards(objective_code,threshold,effect_code) VALUES ('fixture_objective',1,'fixture_effect')");
    await c.query(domain);
    if(database==='bb_test'){
     await c.query(labDomain);
     await c.query("ALTER TABLE public.sim_inventory ADD COLUMN IF NOT EXISTS consumption_receipts jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(consumption_receipts)='object')");
    }
    const before=await fingerprint(c);
    {
     await assert.rejects(checkStartupPair(make,'ci-disposable'),/BB-DATA-003/);
     // Force failure after DDL by removing a table permission.
     await c.query('REVOKE UPDATE ON public.items FROM '+role);
     await assert.rejects(migrateSponsorsImagesOnClient(c,database,'ci-disposable'),/BB-DATA-003/);
     assert.equal(await inspectSponsorsImages(c,database),'legacy');assert.equal(await fingerprint(c),before);
     await c.query('GRANT UPDATE ON public.items TO '+role);
     assert.equal(await migrateSponsorsImagesOnClient(c,database,'ci-disposable'),'migrated');
    }
    assert.equal(await inspectSponsorsImages(c,database),'ready');
    assert.equal(await migrateSponsorsImagesOnClient(c,database,'ci-disposable'),'ready');
    assert.equal(await fingerprint(c),before);
    const {rows:[i]}=await c.query("SELECT icon_file,illustration_file FROM items WHERE code='fixture_item'");
    const {rows:[s]}=await c.query("SELECT description_key,slogan_key,logo_file,origin_destination_id,reach FROM sponsors WHERE code='fixture_sponsor'");
    assert.ok([...Object.values(i),...Object.values(s)].every(v=>v===null));
    for(const bad of ['../test.png','CON.png','con.png','bad.svg','bad name.png','a'.repeat(200)+'.png']){
     await assert.rejects(c.query("UPDATE items SET icon_file=$1 WHERE code='fixture_item'",[bad]),{code:'23514'});
    }
    await assert.rejects(c.query("UPDATE sponsors SET reach='unknown' WHERE code='fixture_sponsor'"),{code:'23514'});
    await assert.rejects(c.query("DELETE FROM sponsors WHERE code='fixture_sponsor'"),{code:'23503'});
    await c.query("UPDATE items SET icon_file='potion_icon.webp',illustration_file='potion_icon.webp' WHERE code='fixture_item'; UPDATE sponsors SET logo_file='guild_logo.png',reach='local' WHERE code='fixture_sponsor'");
    assert.equal(await fingerprint(c),before);
    console.log(database+': tables='+tablesFor(database).length+' sha256='+before+' preserved, valid fields and constraints');
   }finally{await c.end();}
  }
  assert.deepEqual(await checkStartupPair(make,'ci-disposable'),['ready','ready']);
  for(const [database,role] of [['bb','bb_app'],['bb_test','bb_test']]){
   const c=make(database,role);await c.connect();
   try{assert.equal((await c.query("SELECT icon_file FROM items WHERE code='fixture_item'")).rows[0].icon_file,'potion_icon.webp');assert.equal((await c.query("SELECT logo_file FROM sponsors WHERE code='fixture_sponsor'")).rows[0].logo_file,'guild_logo.png');}
   finally{await c.end();}
  }
  // Laboratory guard requires the test role to have no CONNECT privilege on bb.
  await admin.query('REVOKE CONNECT ON DATABASE bb FROM PUBLIC, bb_test; GRANT CONNECT ON DATABASE bb TO bb_app');
  if(process.env.BB_BROWSER_MODULE){const {qualifySponsorsImagesBrowser}=await import('../../scripts/data-studio/qualify-sponsors-images-browser.mjs');await qualifySponsorsImagesBrowser({host:url.hostname,port:Number(url.port),ssl:false});}
 }finally{await admin.end();}
});
