import {inspectGenerationReceipts} from './generation-receipts-core.mjs';
import {placeTables,inventory as placeInventory} from '../../src/data-studio/services/places-core.mjs';
import {readFile} from 'node:fs/promises';
import {tablesFor} from './schema-core.mjs';
import {geographyTables,geographyInventory} from './geography-core.mjs';

const fields=Object.freeze({"items":["icon_file","illustration_file"],"sponsors":["description_key","slogan_key","logo_file","origin_destination_id","reach"]});
const checks=Object.freeze([{"table":"items","col":"icon_file","name":"items_icon_file_check","expr":"icon_file COLLATE \"C\" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(icon_file) <= 200 AND icon_file COLLATE \"C\" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]'"},{"table":"items","col":"illustration_file","name":"items_illustration_file_check","expr":"illustration_file COLLATE \"C\" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(illustration_file) <= 200 AND illustration_file COLLATE \"C\" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]'"},{"table":"sponsors","col":"logo_file","name":"sponsors_logo_file_check","expr":"logo_file COLLATE \"C\" ~ '^[a-z0-9_-]+[.](png|webp)$' AND char_length(logo_file) <= 200 AND logo_file COLLATE \"C\" !~ '^(con|prn|aux|nul|com[0-9]|lpt[0-9])[.]'"},{"table":"sponsors","col":"reach","name":"sponsors_reach_check","expr":"reach COLLATE \"C\" ~ '^(local|territorial|regional|interregional|global)$'"}]);
const count=Object.values(fields).flat().length;
export const migrationBlocked='BB-DATA-003 : migration sponsors/images non autorisee ou schema incompatible ; sauvegarde restaurable et Go requis.';
const sql=await readFile(new URL('../../data/schema/sponsors-images-v1.sql',import.meta.url),'utf8');

function normalize(expr){
 // PostgreSQL deparses casts and redundant grouping. Preserve quoted regex literals exactly.
 return (expr??'').replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|::text|[\s()]+/g,t=>t.startsWith("'")||t.startsWith('"')?t:'');
}
function expectedExpr(expr){return normalize(expr);}
export async function assertMigrationIdentity(client,database,sessionId){
 if(!['bb','bb_test'].includes(database)||typeof sessionId!=='string'||!sessionId)throw Error(migrationBlocked);
 const {rows}=await client.query("SELECT current_database() AS database,current_user AS role,(SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname=current_database()) AS owner,btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id");
 if(rows[0]?.database!==database||rows[0]?.role!=='bb_owner'||rows[0]?.owner!=='bb_owner'||rows[0]?.id!==sessionId)throw Error(migrationBlocked);
}
export async function inspectSponsorsImages(client,database,report=()=>{}){
 const fail=reason=>{report(database+' : '+reason);return 'incompatible';};
 const base=tablesFor(database);
 const {rows:tables}=await client.query("SELECT c.relname AS name,c.relkind AS kind,pg_get_userbyid(c.relowner) AS owner FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','f','v','m')");
 if(!tables.length)return 'fresh';
 const geo=geographyInventory(tables.map(t=>t.name));
 const places=placeInventory(tables.map(t=>t.name));
 if(geo==='partial'||places==='partial'||(places==='complete'&&geo!=='complete'))return fail('referentiels incomplets (geographie='+geo+', etablissements='+places+')');
 const expected=[...base,...(tables.some(t=>t.name==='players')&&geo==='complete'&&places==='complete'?['players']:[]),...(geo==='complete'?geographyTables:[]),...(places==='complete'?placeTables:[])];
 if(tables.some(t=>t.name==='event_effects'))expected.push('event_effects');
 const {rows:[history]}=await client.query("SELECT to_regclass('bb_game.migrations') IS NOT NULL AS present");
 let illustrationMigrated=false;
 if(history.present){
  const {rows:[migration]}=await client.query("SELECT EXISTS(SELECT 1 FROM bb_game.migrations WHERE version=20) AS applied");
  illustrationMigrated=migration.applied;
 }
 if(illustrationMigrated||tables.some(t=>t.name==='event_illustrations')){
  if(!illustrationMigrated)return fail('bibliotheque illustrations sans migration 020');
  expected.push('event_illustrations');
  const {rows:illustrationColumns}=await client.query("SELECT column_name,data_type,is_nullable FROM information_schema.columns WHERE table_schema='public' AND table_name='event_illustrations'");
  const required={code:'text',name:'text',category:'text',filename:'text',archived:'boolean',protected:'boolean'};
  if(illustrationColumns.length!==Object.keys(required).length||illustrationColumns.some(c=>required[c.column_name]!==c.data_type||c.is_nullable!=='NO'))return fail('structure bibliotheque illustrations incompatible');
  const {rows:[protection]}=await client.query("SELECT EXISTS(SELECT 1 FROM public.event_illustrations WHERE code='event_default' AND protected AND NOT archived) AS fallback, EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.event_illustrations'::regclass AND tgname='protect_event_illustration' AND tgenabled IN ('O','A') AND NOT tgisinternal) AS trigger");
  if(!protection.fallback||!protection.trigger)return fail('protection bibliotheque illustrations incompatible');
 }
 if(tables.some(t=>t.name==='player_generation_receipts')){
  if(!expected.includes('players'))return fail('registre generation sans players');
  if(await inspectGenerationReceipts(client,database)!=='ready')return fail('registre generation incompatible');
  expected.push('player_generation_receipts');
 }
 const missing=expected.filter(n=>!tables.some(t=>t.name===n));
 const invalid=tables.filter(t=>expected.includes(t.name)&&(t.kind!=='r'||t.owner!=='bb_owner')).map(t=>t.name);
 const extra=tables.filter(t=>!expected.includes(t.name)).map(t=>t.name);
 if(tables.length!==expected.length||missing.length||invalid.length||extra.length)return fail('inventaire '+tables.length+'/'+expected.length+' ; manquantes : '+(missing.join(', ')||'aucune')+' ; proprietaire/type incorrect : '+(invalid.join(', ')||'aucun')+' ; inattendues : '+(extra.join(', ')||'aucune'));
 const {rows:columns}=await client.query("SELECT table_name,column_name,data_type,is_nullable,column_default,is_identity,is_generated FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('items','sponsors')");
 const {rows:constraints}=await client.query("SELECT t.relname AS table_name,c.conname AS name,c.contype AS type,c.convalidated AS validated,c.connoinherit AS noinherit,pg_get_expr(c.conbin,c.conrelid) AS expression FROM pg_constraint c JOIN pg_class t ON t.oid=c.conrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname='public' AND t.relname IN ('items','sponsors') AND c.conname=ANY($1::text[])",[checks.map(c=>c.name)]);
 const found=columns.filter(c=>fields[c.table_name]?.includes(c.column_name));
 if(!found.length&&!constraints.length){report(database+' : ancien contrat sponsors/images ; migration avec sauvegarde et Go explicite requise');return 'legacy';}
 if(found.length!==count||constraints.length!==checks.length){
  const missingColumns=Object.entries(fields).flatMap(([t,cols])=>cols.filter(n=>!found.some(c=>c.table_name===t&&c.column_name===n)).map(n=>t+'.'+n));
  const missingChecks=checks.filter(c=>!constraints.some(x=>x.table_name===c.table&&x.name===c.name)).map(c=>c.name);
  return fail('contrat sponsors/images partiel ; colonnes '+found.length+'/'+count+' (manquantes : '+(missingColumns.join(', ')||'aucune')+') ; contraintes '+constraints.length+'/'+checks.length+' (manquantes : '+(missingChecks.join(', ')||'aucune')+')');
 }
 const wrongColumns=found.filter(c=>c.data_type!=='text'||c.is_nullable!=='YES'||c.column_default!==null||c.is_identity!=='NO'||c.is_generated!=='NEVER');
 if(wrongColumns.length)return fail('definition de colonnes incompatible : '+wrongColumns.map(c=>c.table_name+'.'+c.column_name).join(', '));
 for(const c of checks){
  const actual=constraints.find(x=>x.table_name===c.table&&x.name===c.name);
  if(!actual||actual.type!=='c'||actual.validated!==true||actual.noinherit!==false)return fail('contrainte absente, invalide ou non validee : '+c.table+'.'+c.name);
  if(normalize(actual.expression)!==expectedExpr(c.expr))return fail('expression de contrainte incompatible : '+c.table+'.'+c.name);
 }
 return 'ready';
}
export async function checkStartupPair(clientFactory,sessionId,{allowMissing=false,report=()=>{}}={}){
 const states=[];
 for(const database of ['bb_test','bb']){
  const client=clientFactory(database);
  try{
   await client.connect();
   await assertMigrationIdentity(client,database,sessionId);
   const state=await inspectSponsorsImages(client,database,report);states.push(state);report(database+' : contrat sponsors/images '+state);
  }catch(e){if(allowMissing&&e?.code==='3D000'){states.push('fresh');report(database+' : base absente, initialisation requise');}else{report(database+' : verification de l identite ou connexion non confirmee');throw e;}}
  finally{await client.end();}
 }
 if(states.some(s=>!['fresh','ready'].includes(s)))throw Error(migrationBlocked);
 return states;
}
export async function migrateSponsorsImagesOnClient(client,database,sessionId){
 await client.query('BEGIN');
 try{
  await assertMigrationIdentity(client,database,sessionId);
  await client.query("SET LOCAL lock_timeout='5s'");
  await client.query('SELECT pg_advisory_xact_lock(55433,5)');
  const state=await inspectSponsorsImages(client,database);
  if(!['legacy','ready'].includes(state))throw Error(migrationBlocked);
  if(state==='legacy'){
   await client.query(sql);
   if(await inspectSponsorsImages(client,database)!=='ready')throw Error(migrationBlocked);
  }
  const role=database==='bb'?'bb_app':'bb_test';
  const {rows}=await client.query("SELECT bool_and(has_table_privilege($1, t, p)) AS ok FROM unnest(ARRAY['public.items','public.sponsors']) AS t CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) AS p",[role]);
  if(rows[0]?.ok!==true)throw Error(migrationBlocked);
  await client.query('COMMIT');
  return state==='legacy'?'migrated':'ready';
 }catch(e){try{await client.query('ROLLBACK');}catch{}throw e;}
}
