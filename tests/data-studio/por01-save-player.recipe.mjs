import test from 'node:test';
import assert from 'node:assert/strict';
import {savePlayer} from '../../src/data-studio/services/players.mjs';
import pg from 'pg';
import {mkdir,writeFile,rm} from 'node:fs/promises';
import sharp from 'sharp';
const fixture={first_name:'POR01',race_id:'human',position_id:'lineman',gender:'male',age:24,ma:6,st:3,ag:3,av:8,value:0};
test('real savePlayer on isolated PostgreSQL',async()=>{
 const url=process.env.POR01_RECIPE_URL;
 assert.ok(url,'recipe URL required');
 const parsed=new URL(url);
 assert.equal(parsed.pathname,'/por01_recipe');
 assert.ok(['localhost','127.0.0.1'].includes(parsed.hostname));
 const client=new pg.Client({connectionString:url});
 await client.connect();
 const db={query:(...args)=>client.query(...args),transaction:async fn=>{
  await client.query('BEGIN');
  try{const r=await fn(client);await client.query('COMMIT');return r;}
  catch(e){await client.query('ROLLBACK');throw e;}
 }};
 try{
  const result=await client.query('SELECT current_database() AS name');
  assert.equal(result.rows[0].name,'por01_recipe');
  const none=await savePlayer(db,fixture);
  assert.equal(none.portrait_config,null);assert.equal(none.portrait_path,null);
  await assert.rejects(savePlayer(db,{...fixture,portrait_config:{},portrait_path:'x'}),{code:'AMBIGUOUS_MODE'});
  await assert.rejects(savePlayer(db,{...fixture,portrait_config:{}}),{code:'INVALID_STRUCTURE'});
  await assert.rejects(savePlayer(db,{revision:none.revision,portrait_config:{},portrait_path:'x'},none.id),{code:'AMBIGUOUS_MODE'});
  const unchanged=(await client.query('SELECT * FROM public.players WHERE id=$1',[none.id])).rows[0];
  assert.equal(unchanged.portrait_config,null);assert.equal(unchanged.portrait_path,null);
  const customPath='assets/portraits/por01-recipe-only/test.png';
  await mkdir('assets/portraits/por01-recipe-only',{recursive:true});
  try {
   await writeFile(customPath,await sharp({create:{width:16,height:16,channels:3,background:'#557799'}}).png().toBuffer(),{flag:'wx'});
   const custom=await savePlayer(db,{...fixture,portrait_path:customPath});
   assert.equal(custom.portrait_path,customPath);
   assert.equal(custom.portrait_config,null);
   await assert.rejects(savePlayer(db,{revision:custom.revision,portrait_config:{}},custom.id),{code:'AMBIGUOUS_MODE'});
   await client.query('DELETE FROM public.players WHERE id=$1',[custom.id]);
  } finally {await rm('assets/portraits/por01-recipe-only/test.png',{force:true});}
  const updated=await savePlayer(db,{revision:none.revision,age:25},none.id);
  assert.equal(updated.age,25);
  assert.equal((await client.query('SELECT count(*)::int AS n FROM public.players')).rows[0].n,1);
 }finally{await client.end();}
});
