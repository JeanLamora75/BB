import {isDeepStrictEqual} from 'node:util';
import {readFile} from 'node:fs/promises';
import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
import {assertMigrationIdentity} from './sponsors-images-core.mjs';
import {placeTables,placeColumns,placeTypes,inventory,legacyShopTypes,shopTemplateSeeds,legacyShopSchema,legacyShopMinuteSchema,schemaDefaults,schemaWithDefaults,daysToMinutes,validateParameters,typeFor} from '../../src/data-studio/services/places-core.mjs';
const ddl=await readFile(new URL('../../data/schema/places-v1.sql',import.meta.url),'utf8');

// Recognize exactly the previous eight-type contract, never an arbitrary partial catalogue.
export function classifyPlaceTypes(types){
 const shop=typeFor('shop'),oldShop={...shop,parameter_schema:legacyShopSchema()};
 const same=(r,t)=>r.code===t.code&&r.family===t.family&&isDeepStrictEqual(r.parameter_schema,t.parameter_schema);
 const current=(r,t)=>{
  if(r.code!==t.code||r.family!==t.family)return false;
  try{return isDeepStrictEqual(r.parameter_schema,schemaWithDefaults(t,schemaDefaults(r.parameter_schema)));}catch{return false;}
 };
 if(types.length===placeTypes.length&&placeTypes.every(t=>types.some(r=>current(r,t))))return 'current';
 const minuteTypes=placeTypes.map(t=>t.code==='shop'?{...t,parameter_schema:legacyShopMinuteSchema()}:t);
 if(types.length===minuteTypes.length&&minuteTypes.every(t=>types.some(r=>current(r,t))))return 'category';
 const oldTypes=placeTypes.map(t=>t.code==='shop'?oldShop:t);
 if(!oldTypes.every(t=>types.some(r=>same(r,t))))return 'incompatible';
 if(types.length===oldTypes.length)return 'days';
 if(types.length===oldTypes.length+legacyShopTypes.length&&legacyShopTypes.every(code=>types.some(r=>same(r,{...oldShop,code}))))return 'legacy';
 return 'incompatible';
}
// Strip only the obsolete category, and validate every remaining value.
export function removeShopCategory(params){
 if(!params||typeof params!=='object'||Array.isArray(params))throw Error('BB-PLACES: parametres historiques incompatibles');
 const {shop_category,...rest}=params;
 return validateParameters(typeFor('shop'),rest);
}
export function convertShopDuration(params){
 if(!params||!Object.hasOwn(params,'refresh_days')||Object.hasOwn(params,'refresh_minutes'))throw Error('BB-PLACES: duree historique incompatible');
 const {refresh_days,...rest}=params;
 return removeShopCategory({...rest,refresh_minutes:daysToMinutes(refresh_days)});
}
export async function migrateShopDurations(c,fromDays=true){
 const convert=fromDays?convertShopDuration:removeShopCategory;
 for(const table of ['place_templates','places']){
  const pk=table==='places'?'id':'code';
  const {rows}=await c.query("SELECT "+pk+",parameters FROM public."+table+" WHERE place_type_code='shop' FOR UPDATE");
  for(const row of rows){
   const params=convert(row.parameters);
   await c.query('UPDATE public.'+table+' SET parameters=$2 WHERE '+pk+'=$1',[row[pk],params]);
  }
 }
 const {rows}=await c.query("SELECT parameter_schema FROM public.place_types WHERE code='shop'");
 const schema=schemaWithDefaults(typeFor('shop'),convert(schemaDefaults(rows[0].parameter_schema)));
 await c.query("UPDATE public.place_types SET parameter_schema=$1 WHERE code='shop'",[schema]);
}
// Caller holds the migration transaction and owner identity. No permanent tables or FKs are dropped.
export async function consolidateShopTypes(c){
 await c.query('LOCK TABLE public.place_types, public.place_templates, public.places IN SHARE ROW EXCLUSIVE MODE');
 await c.query('CREATE TEMP TABLE bb_shop_template_links (id text PRIMARY KEY, template_code text NOT NULL) ON COMMIT DROP');
 const links=await c.query('INSERT INTO pg_temp.bb_shop_template_links(id,template_code) SELECT id,template_code FROM public.places WHERE place_type_code=ANY($1::text[]) AND template_code IS NOT NULL',[legacyShopTypes]);
 // Temporarily detach legacy template references so that the immediate composite FK remains valid.
 await c.query('UPDATE public.places SET template_code=NULL WHERE place_type_code=ANY($1::text[]) AND template_code IS NOT NULL',[legacyShopTypes]);
 // Keep explicit specialties, and recover the old type as specialty only if none was specified.
 for(const table of ['place_templates','places']){
  await c.query("UPDATE public."+table+" SET parameters=CASE WHEN COALESCE(parameters->>'shop_category','')='' THEN jsonb_set(parameters,'{shop_category}',to_jsonb(place_type_code),true) ELSE parameters END,place_type_code='shop' WHERE place_type_code=ANY($1::text[])",[legacyShopTypes]);
 }
 const restored=await c.query('UPDATE public.places AS p SET template_code=l.template_code FROM pg_temp.bb_shop_template_links AS l WHERE p.id=l.id');
 if(restored.rowCount!==links.rowCount)throw Error('BB-PLACES: liens de gabarits non restaures');
 const removed=await c.query('DELETE FROM public.place_types WHERE code=ANY($1::text[])',[legacyShopTypes]);
 if(removed.rowCount!==legacyShopTypes.length)throw Error('BB-PLACES: types historiques incomplets');
}
export async function seedShopTemplates(c,existingCategories=[]){
 for(const seed of shopTemplateSeeds){
  const category=seed.code.slice('tpl_shop_'.length);
  if(existingCategories.includes(category))continue;
  const found=await c.query("SELECT code FROM public.place_templates WHERE place_type_code='shop' AND code=$1 LIMIT 1",[seed.code]);
  if(found.rows.length)continue;
  // No overwrite of an existing user template, even if a reserved code is occupied.
  const result=await c.query('INSERT INTO public.place_templates(code,place_type_code,name_key,description_key,parameters) VALUES($1,$2,$3,$4,$5) ON CONFLICT(code) DO NOTHING',[seed.code,seed.place_type_code,seed.name_key,seed.description_key,seed.parameters]);
  if(result.rowCount!==1)throw Error('BB-PLACES: code de gabarit reserve deja utilise');
 }
}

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
  await c.query('ALTER TABLE public.places ADD COLUMN IF NOT EXISTS icon_code text');
  const cols=(await c.query("SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name=ANY($1::text[]) ORDER BY ordinal_position",[placeTables])).rows;
  for(const t of placeTables){
   const actual=cols.filter(c=>c.table_name===t);
   const expectedType=name=>({created_at:'timestamp with time zone',parameters:'jsonb',parameter_schema:'jsonb',selection_weight:'integer',price_modifier:'numeric',probability_override:'numeric'}[name]??'text');
   if(JSON.stringify(actual.map(c=>c.column_name).sort())!==JSON.stringify([...placeColumns[t]].sort())||actual.some(c=>c.data_type!==expectedType(c.column_name))){const safe=s=>String(s).replace(/[^a-zA-Z0-9_ ]/g,'?');console.error('[BB-PLACES] '+database+' / '+t+' : manquantes='+placeColumns[t].filter(n=>!actual.some(c=>c.column_name===n)).join(',')+' ; supplementaires='+actual.filter(c=>!placeColumns[t].includes(c.column_name)).map(c=>safe(c.column_name)+':'+safe(c.data_type)).join(',')+' ; types incompatibles='+actual.filter(c=>placeColumns[t].includes(c.column_name)&&c.data_type!==expectedType(c.column_name)).map(c=>safe(c.column_name)+':'+safe(c.data_type)).join(',')+' ; ordre='+actual.map(c=>safe(c.column_name)).join(','));throw Error('BB-PLACES: schema incompatible');}
  }
  await c.query('LOCK TABLE public.place_types, public.place_templates, public.places IN SHARE ROW EXCLUSIVE MODE');
  const readTypes=async()=>(await c.query('SELECT code,family,parameter_schema FROM public.place_types ORDER BY code')).rows;
  const version=classifyPlaceTypes(await readTypes());
  if(version==='incompatible')throw Error('BB-PLACES: types incompatibles');
  if(version==='legacy')await consolidateShopTypes(c);
  const existingCategories=version==='legacy'?(await c.query("SELECT DISTINCT parameters->>'shop_category' AS category FROM public.place_templates WHERE place_type_code='shop'")).rows.map(r=>r.category):[];
  if(version==='days'||version==='legacy'||version==='category')await migrateShopDurations(c,version!=='category');
  if(classifyPlaceTypes(await readTypes())!=='current')throw Error('BB-PLACES: consolidation incomplete');
  if(state==='absent'||version==='legacy')await seedShopTemplates(c,existingCategories);
  const role=database==='bb'?'bb_app':'bb_test';
  await c.query('GRANT UPDATE (parameter_schema) ON public.place_types TO '+role);
  const permissions=await c.query("SELECT has_table_privilege($1,'public.place_types','SELECT') AND NOT has_table_privilege($1,'public.place_types','UPDATE') AND has_column_privilege($1,'public.place_types','parameter_schema','UPDATE') AND NOT has_column_privilege($1,'public.place_types','code','UPDATE') AND (SELECT bool_and(has_table_privilege($1,'public.'||t,p)) FROM unnest($2::text[]) AS t CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) AS p) AS ok",[role,placeTables.slice(1)]);
  if(permissions.rows[0]?.ok!==true)throw Error('BB-PLACES: droits incomplets');
  await c.query('COMMIT');return state==='absent'?'created':version==='legacy'?'consolidated':version==='days'?'durations-migrated':version==='category'?'category-removed':'ready';
 }catch(e){try{await c.query('ROLLBACK');}catch{}throw e;}
}
export async function migratePlaces(sessionId){
 const secrets=await readCredentials(),{Client}=(await import('pg')).default;
 for(const database of ['bb_test','bb']){
  const c=new Client({...connectionOptions('owner',secrets),database});
  try{await c.connect();console.log('[BB-PLACES] '+database+' : '+await migratePlacesOnClient(c,database,sessionId));}finally{await c.end();}
 }
}
