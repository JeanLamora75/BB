import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {listPlayers} from '../src/data-studio/services/players.mjs';
test('presence filters on PostgreSQL: none, procedural, custom, ambiguous',async()=>{
 const client=new pg.Client({connectionString:process.env.POR06_DATABASE_URL});await client.connect();
 try{
 await client.query("CREATE TABLE public.players(id int, first_name text, status text, portrait_path text, portrait_config jsonb, updated_at timestamptz DEFAULT now())");
 await client.query("INSERT INTO public.players(id,first_name,status,portrait_path,portrait_config) VALUES (1,'none','active',NULL,NULL),(2,'procedural','active',NULL,'{}'),(3,'custom','active','example.png',NULL),(4,'ambiguous','active','example.png','{}')");
 for(const [filter,ids] of [['yes',[2,3,4]],['no',[1]],['',[1,2,3,4]]]){
  const result=await listPlayers(client,new URLSearchParams({portrait:filter,sort:'id'}));
  assert.deepEqual(result.rows.map(r=>r.id),ids);assert.equal(result.total,ids.length);assert.equal(result.counts.total,4);
 }
 }finally{await client.end();}
});
