import {isDeepStrictEqual} from 'node:util';
import {readFile} from 'node:fs/promises';
import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
import {assertMigrationIdentity} from './sponsors-images-core.mjs';
import {placeTables,placeColumns,placeTypes,inventory} from '../../src/data-studio/services/places-core.mjs';
const ddl=await readFile(new URL('../../data/schema/places-v1.sql',import.meta.url),'utf8');
export async function migratePlacesOnClient(c,database,sessionId){
 await c.query('BEGIN');
 try{
  await assertMigrationIdentity(c,database,sessionId);
  await c.query("SET LOCAL lock_timeout='5s'");
  await c.query('SELECT pg_advisory_xact_lock(55433,5)');
  const {rows}=await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
  const state=inventory(rows.map(r=>r.table_name));
  if(state==='partial')throw Error('BB-PLACES: schema partiel');
  if(state==='absent'){
   await c.query(ddl);
   await c.query('INSERT INTO public.place_types(code,name_key,description_key,family,parameter_schema) SELECT code,name_key,description_key,family,parameter_schema FROM jsonb_to_recordset($1::jsonb) AS x(code text,name_key text,description_key text,family text,parameter_schema jsonb)',[JSON.stringify(placeTypes)]);
  }
  const cols=(await c.query("SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=ANY($1::text[]) ORDER BY ordinal_position",[placeTables])).rows;
  for(const t of placeTables){
   const actual=cols.filter(c=>c.table_name===t);
   if(JSON.stringify(actual.map(c=>c.column_name))!==JSON.stringify(placeColumns[t])||actual.some(c=>c.data_type!==({created_at:'timestamp with time zone',parameters:'jsonb',parameter_schema:'jsonb',selection_weight:'integer',price_modifier:'numeric',probability_override:'numeric'}[c.column_name]??'text')))throw Error('BB-PLACES: schema incompatible');
  }
  const types=(await c.query('SELECT code,family,parameter_schema FROM public.place_types ORDER BY code')).rows;
  if(types.length!==placeTypes.length||placeTypes.some(t=>!types.some(r=>r.code===t.code&&r.family===t.family&&isDeepStrictEqual(r.parameter_schema,t.parameter_schema))))throw Error('BB-PLACES: types incompatibles');
  const role=database==='bb'?'bb_app':'bb_test';
  const permissions=await c.query("SELECT has_table_privilege($1,'public.place_types','SELECT') AND NOT has_table_privilege($1,'public.place_types','UPDATE') AND (SELECT bool_and(has_table_privilege($1,'public.'||t,p)) FROM unnest($2::text[]) AS t CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) AS p) AS ok",[role,placeTables.slice(1)]);
  if(permissions.rows[0]?.ok!==true)throw Error('BB-PLACES: droits incomplets');
  await c.query('COMMIT');return state==='absent'?'created':'ready';
 }catch(e){try{await c.query('ROLLBACK');}catch{}throw e;}
}
export async function migratePlaces(sessionId){
 const secrets=await readCredentials(),{Client}=(await import('pg')).default;
 for(const database of ['bb_test','bb']){
  const c=new Client({...connectionOptions('owner',secrets),database});
  try{await c.connect();console.log('[BB-PLACES] '+database+' : '+await migratePlacesOnClient(c,database,sessionId));}finally{await c.end();}
 }
}
