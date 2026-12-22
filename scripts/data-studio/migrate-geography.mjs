import {readFile} from 'node:fs/promises';
import {pilot} from '../../data/world/geography/pilot.mjs';
import {geographyTables,geographyInventory,geographySeed} from './geography-core.mjs';
import {assertMigrationIdentity} from './sponsors-images-core.mjs';
import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
const schema=await readFile(new URL('../../data/schema/geography-v1.sql',import.meta.url),'utf8');
// Keep the approved standalone SQL, but execute its statements inside the
// same transaction as the first import. Failure rolls back both DDL and data.
const ddl=schema.slice(schema.indexOf('CREATE TABLE public.regions'),schema.lastIndexOf('COMMIT;'));
const expected={regions:['id','reference_name','name_key','description_key','created_at'],territories:['id','region_id','reference_name','name_key','description_key','capital_destination_id','coat_of_arms_file','created_at'],destinations:['id','territory_id','american_name','name_key','description_key','category','illustration_file','created_at']};
export async function fillMissingCapitals(client){
 const result=await client.query(`WITH unique_metropoles AS (
 SELECT territory_id, min(id) AS destination_id
 FROM public.destinations
 WHERE category = 'M'
 GROUP BY territory_id
 HAVING count(*) = 1
)
UPDATE public.territories AS t
 SET capital_destination_id = m.destination_id
 FROM unique_metropoles AS m
 WHERE t.id = m.territory_id AND t.capital_destination_id IS NULL`);
 return result.rowCount;
}
export async function migrateGeographyOnClient(client,database,sessionId){
 await client.query('BEGIN');
 try{
  await assertMigrationIdentity(client,database,sessionId);
  await client.query("SET LOCAL lock_timeout='5s'");
  await client.query('SELECT pg_advisory_xact_lock(55433,5)');
  const {rows}=await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
  const state=geographyInventory(rows.map(r=>r.table_name));
  if(state==='partial')throw Error('BB-GEO: schema partiel');
  if(state==='absent'){
   await client.query(ddl);
   const seed=geographySeed(pilot);
   for(const table of geographyTables){
    const records=seed[table],keys=Object.keys(records[0]);
    // One bounded parameterized statement per table, not a row-by-row roundtrip.
    await client.query('INSERT INTO public.'+table+' ('+keys.join(',')+') SELECT '+keys.join(',')+' FROM jsonb_to_recordset($1::jsonb) AS x('+keys.map(k=>k+' text').join(',')+')',[JSON.stringify(records)]);
   }
  }
  const columns=(await client.query("SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=ANY($1::text[]) ORDER BY ordinal_position",[geographyTables])).rows;
  for(const table of geographyTables){const actual=columns.filter(c=>c.table_name===table);const missing=expected[table].filter(name=>!actual.some(c=>c.column_name===name));const optional=c=>table==='destinations'&&c.column_name==='panorama_code'&&c.data_type==='text';const extra=actual.filter(c=>!expected[table].includes(c.column_name)&&!optional(c));const wrong=actual.filter(c=>expected[table].includes(c.column_name)&&c.data_type!==(c.column_name==='created_at'?'timestamp with time zone':'text'));if(missing.length||extra.length||wrong.length||JSON.stringify(actual.filter(c=>!optional(c)).map(c=>c.column_name))!==JSON.stringify(expected[table])){const safe=s=>String(s).replace(/[^a-zA-Z0-9_ ]/g,'?');console.error('[BB-GEO] '+database+' / '+table+' : manquantes='+missing.join(',')+' ; supplementaires='+extra.map(c=>safe(c.column_name)+':'+safe(c.data_type)).join(',')+' ; types incompatibles='+wrong.map(c=>safe(c.column_name)+':'+safe(c.data_type)).join(',')+' ; ordre='+actual.map(c=>safe(c.column_name)).join(','));throw Error('BB-GEO: schema incompatible');}}
  const role=database==='bb'?'bb_app':'bb_test';
  const permissions=await client.query("SELECT bool_and(has_table_privilege($1,'public.'||t,p)) AS ok FROM unnest($2::text[]) AS t CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) AS p",[role,geographyTables]);
  if(permissions.rows[0]?.ok!==true)throw Error('BB-GEO: droits incomplets');
  await fillMissingCapitals(client);
  await client.query('COMMIT');return state==='absent'?'created':'ready';
 }catch(e){try{await client.query('ROLLBACK');}catch{}throw e;}
}
export async function migrateGeography(sessionId){
 const secrets=await readCredentials(),{Client}=(await import('pg')).default;
 for(const database of ['bb_test','bb']){
  const c=new Client({...connectionOptions('owner',secrets),database});
  try{await c.connect();const result=await migrateGeographyOnClient(c,database,sessionId);console.log('[BB-GEO] '+database+' : '+result);}finally{await c.end();}
 }
}
