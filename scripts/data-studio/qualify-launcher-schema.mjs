// Only runs in the isolated CI PostgreSQL 18 service. Never targets a developer cluster.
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
 console.log('PASS PostgreSQL 18: fresh, base, geography, establishments, incompatible inventory and ready replay');
}finally{await admin.end();}
