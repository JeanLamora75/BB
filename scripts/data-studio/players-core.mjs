import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {assertMigrationIdentity,inspectSponsorsImages} from './sponsors-images-core.mjs';
import {tablesFor} from './schema-core.mjs';
import {geographyTables} from './geography-core.mjs';
import {placeTables} from '../../src/data-studio/services/places-core.mjs';
export const playersBlocked='BB-DATA-004 : migration players requise ou incompatible ; sauvegarde restaurable et Go requis.';
const ddl=await readFile(new URL('../../data/schema/players-v1.sql',import.meta.url),'utf8');
const columns=[{"name":"id","type":"uuid","nullable":false,"def":"gen_random_uuid()"},{"name":"team_id","type":"uuid","nullable":true,"def":null},{"name":"first_name","type":"text","nullable":false,"def":null},{"name":"race_id","type":"text","nullable":false,"def":null},{"name":"position_id","type":"text","nullable":false,"def":null},{"name":"gender","type":"text","nullable":false,"def":null},{"name":"status","type":"text","nullable":false,"def":"'active'::text"},{"name":"player_type","type":"text","nullable":false,"def":"'regular'::text"},{"name":"last_name","type":"text","nullable":true,"def":null},{"name":"nickname","type":"text","nullable":true,"def":null},{"name":"birthplace_id","type":"text","nullable":true,"def":null},{"name":"profile_id","type":"text","nullable":true,"def":null},{"name":"portrait_path","type":"text","nullable":true,"def":null},{"name":"injury_code","type":"text","nullable":true,"def":null},{"name":"age","type":"integer","nullable":false,"def":null},{"name":"ma","type":"integer","nullable":false,"def":null},{"name":"st","type":"integer","nullable":false,"def":null},{"name":"ag","type":"integer","nullable":false,"def":null},{"name":"av","type":"integer","nullable":false,"def":null},{"name":"value","type":"integer","nullable":false,"def":null},{"name":"height_cm","type":"integer","nullable":true,"def":null},{"name":"weight_kg","type":"integer","nullable":true,"def":null},{"name":"morale","type":"integer","nullable":true,"def":null},{"name":"salary","type":"integer","nullable":true,"def":null},{"name":"xp","type":"integer","nullable":false,"def":"0"},{"name":"reputation","type":"integer","nullable":false,"def":"0"},{"name":"fatigue","type":"integer","nullable":false,"def":"0"},{"name":"niggling_injuries","type":"integer","nullable":false,"def":"0"},{"name":"matches_played","type":"integer","nullable":false,"def":"0"},{"name":"touchdowns","type":"integer","nullable":false,"def":"0"},{"name":"completions","type":"integer","nullable":false,"def":"0"},{"name":"interceptions","type":"integer","nullable":false,"def":"0"},{"name":"casualties","type":"integer","nullable":false,"def":"0"},{"name":"mvp_awards","type":"integer","nullable":false,"def":"0"},{"name":"knockouts","type":"integer","nullable":false,"def":"0"},{"name":"kills","type":"integer","nullable":false,"def":"0"},{"name":"catches","type":"integer","nullable":false,"def":"0"},{"name":"ejections","type":"integer","nullable":false,"def":"0"},{"name":"skills","type":"text[]","nullable":false,"def":"'{}'::text[]"},{"name":"portrait_config","type":"jsonb","nullable":true,"def":null},{"name":"is_captain","type":"boolean","nullable":false,"def":"false"},{"name":"injury_until","type":"timestamp with time zone","nullable":true,"def":null},{"name":"created_at","type":"timestamp with time zone","nullable":false,"def":"CURRENT_TIMESTAMP"},{"name":"updated_at","type":"timestamp with time zone","nullable":false,"def":"CURRENT_TIMESTAMP"}];
const constraints=["players_ag_positive","players_age_positive","players_av_positive","players_birthplace_fk","players_birthplace_id_nonempty","players_captain_team","players_casualties_nonnegative","players_catches_nonnegative","players_completions_nonnegative","players_ejections_nonnegative","players_fatigue_nonnegative","players_first_name_nonempty","players_gender_nonempty","players_height_cm_positive","players_injury_code_nonempty","players_interceptions_nonnegative","players_kills_nonnegative","players_knockouts_nonnegative","players_last_name_nonempty","players_ma_positive","players_matches_played_nonnegative","players_mvp_awards_nonnegative","players_nickname_nonempty","players_niggling_injuries_nonnegative","players_pkey","players_player_type_nonempty","players_portrait_object","players_portrait_path_nonempty","players_position_id_nonempty","players_profile_id_nonempty","players_race_id_nonempty","players_reputation_nonnegative","players_salary_nonnegative","players_skills_check","players_st_positive","players_status_check","players_status_nonempty","players_touchdowns_nonnegative","players_type_check","players_value_nonnegative","players_weight_kg_positive","players_xp_nonnegative"];
const indexes=["players_birthplace_idx","players_captain_idx","players_pkey","players_position_idx","players_race_idx","players_skills_idx","players_team_idx"];
const roleFor=d=>d==='bb'?'bb_app':'bb_test';
export async function inspectPlayers(c,database){
 const {rows}=await c.query("SELECT c.relname AS name,c.relkind AS kind,pg_get_userbyid(c.relowner) AS owner FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','f','v','m')");
 if(!rows.length)return 'fresh';
 if(await inspectSponsorsImages(c,database)!=='ready')return 'incompatible';
 const p=rows.find(r=>r.name==='players');
 if(!p)return 'legacy';
 if(![...tablesFor(database),...geographyTables,...placeTables].every(n=>rows.some(r=>r.name===n))||p.kind!=='r'||p.owner!=='bb_owner')return 'incompatible';
 const {rows:actual}=await c.query("SELECT a.attname AS name,format_type(a.atttypid,a.atttypmod) AS type,NOT a.attnotnull AS nullable,pg_get_expr(d.adbin,d.adrelid) AS def FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid='public.players'::regclass AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum");
 const progressionColumn=actual.find(c=>c.name==='progression');
 if(progressionColumn&&(progressionColumn.type!=='jsonb'||progressionColumn.nullable||!/^'.*'::jsonb$/.test(progressionColumn.def??'')||!isDeepStrictEqual(JSON.parse(progressionColumn.def.slice(1,-8)),{applied:[],pending:[]})))return 'incompatible';
 if(progressionColumn)actual.splice(actual.indexOf(progressionColumn),1);
 const clubColumn={name:'club_id',type:'uuid',nullable:true,def:null};
 const effectsColumn={name:'active_effects',type:'jsonb',nullable:false,def:"'[]'::jsonb"};
 const equipmentColumn={name:'equipment',type:'jsonb',nullable:false,def:"'[]'::jsonb"};
 const equipmentLinked=actual.some(c=>c.name==='equipment');
 if(equipmentLinked&&!isDeepStrictEqual(actual.pop(),equipmentColumn))return 'incompatible';
 const effectsLinked=isDeepStrictEqual(actual,[...columns,clubColumn,effectsColumn]);
 if(equipmentLinked&&!effectsLinked)return 'incompatible';
 const clubLinked=effectsLinked||isDeepStrictEqual(actual,[...columns,clubColumn]);
 if(!clubLinked&&!isDeepStrictEqual(actual,columns))return 'incompatible';
 const {rows:cons}=await c.query("SELECT conname AS name,convalidated AS valid,contype AS type,confrelid=to_regclass('public.destinations') AS destination,confrelid=to_regclass('bb_game.clubs') AS club,confdeltype AS deletion FROM pg_constraint WHERE conrelid='public.players'::regclass AND contype<>'n' ORDER BY conname");
 if(!isDeepStrictEqual(cons.map(x=>x.name).sort(),clubLinked?[...constraints,'players_club_fk',...(effectsLinked?['players_active_effects_array']:[]),...(equipmentLinked?['players_equipment_array']:[])].sort():constraints)||cons.some(x=>!x.valid)||!cons.some(x=>x.name==='players_birthplace_fk'&&x.type==='f'&&x.destination&&x.deletion==='r')||cons.filter(x=>x.type==='f').length!==(clubLinked?2:1)||clubLinked&&!cons.some(x=>x.name==='players_club_fk'&&x.type==='f'&&x.club&&x.deletion==='r'))return 'incompatible';
 const {rows:idx}=await c.query("SELECT i.relname AS name,x.indisvalid AS valid,x.indisunique AS unique,am.amname AS method,pg_get_expr(x.indpred,x.indrelid) AS predicate,pg_get_indexdef(x.indexrelid,1,true) AS key FROM pg_index x JOIN pg_class i ON i.oid=x.indexrelid JOIN pg_am am ON am.oid=i.relam WHERE x.indrelid='public.players'::regclass");
 if(!isDeepStrictEqual(idx.map(x=>x.name).sort(),clubLinked?[...indexes,'players_club_idx'].sort():indexes)||idx.some(x=>!x.valid)||clubLinked&&!idx.some(x=>x.name==='players_club_idx'&&!x.unique&&x.method==='btree'&&x.key==='club_id'&&x.predicate===null)||!idx.some(x=>x.name==='players_captain_idx'&&x.unique&&x.predicate==='is_captain'&&x.key==='team_id')||!idx.some(x=>x.name==='players_skills_idx'&&x.method==='gin'&&x.key==='skills'))return 'incompatible';
 const {rows:[guard]}=await c.query("SELECT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.players'::regclass AND tgname='players_touch' AND NOT tgisinternal AND tgenabled='O' AND tgfoid=to_regprocedure('public.players_touch()') AND tgtype=19) AS trigger,(SELECT bool_and(has_table_privilege($1,'public.players',p)) FROM unnest(ARRAY['SELECT','INSERT','UPDATE']) AS p) AND NOT has_table_privilege($1,'public.players','DELETE,TRUNCATE,TRIGGER,REFERENCES') AND NOT has_table_privilege($2,'public.players','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') AS privileges",[roleFor(database),database==='bb'?'bb_test':'bb_app']);
 return guard?.trigger&&guard?.privileges?'ready':'incompatible';
}
export async function inspectPlayersPair(factory,sessionId,{allowMissing=false}={}){
 const states=[];
 for(const database of ['bb_test','bb']){
  const c=factory(database);
  try{await c.connect();await assertMigrationIdentity(c,database,sessionId);states.push(await inspectPlayers(c,database));}
  catch(e){if(allowMissing&&e.code==='3D000')states.push('fresh');else throw e;}
  finally{await c.end();}
 }
 return states;
}
export async function migratePlayersOnClient(c,database,sessionId){
 await c.query('BEGIN');
 try{
  await assertMigrationIdentity(c,database,sessionId);
  await c.query("SET LOCAL lock_timeout='5s'");
  await c.query('SELECT pg_advisory_xact_lock(55433,5)');
  if(await inspectSponsorsImages(c,database)!=='ready')throw Error(playersBlocked);
  const {rows}=await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
  const expected=[...tablesFor(database),...geographyTables,...placeTables];
  const names=rows.map(r=>r.table_name);
  if(!expected.every(n=>names.includes(n))||names.some(n=>!['players','player_generation_receipts','event_effects'].includes(n)&&!expected.includes(n)))throw Error(playersBlocked);
  const state=await inspectPlayers(c,database);
  if(!['legacy','ready'].includes(state))throw Error(playersBlocked);
  if(state==='legacy'){
   await c.query(ddl);
   const role=roleFor(database);
   await c.query('GRANT SELECT, INSERT, UPDATE ON public.players TO '+role);
   await c.query('GRANT EXECUTE ON FUNCTION public.players_valid_skills(text[]) TO '+role);
   if(await inspectPlayers(c,database)!=='ready')throw Error(playersBlocked);
  }
  await c.query('COMMIT');return state==='legacy'?'created':'ready';
 }catch(e){try{await c.query('ROLLBACK');}catch{}throw e;}
}
export async function migratePlayers(sessionId,factory){
 const states=await inspectPlayersPair(factory,sessionId);
 if(states.some(s=>!['legacy','ready'].includes(s)))throw Error(playersBlocked);
 // Validate both inventories before the first write.
 for(const database of ['bb_test','bb']){
  const c=factory(database);
  try{await c.connect();await assertMigrationIdentity(c,database,sessionId);if(await inspectSponsorsImages(c,database)!=='ready')throw Error(playersBlocked);
   const {rows}=await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'");
   const expected=[...tablesFor(database),...geographyTables,...placeTables];if(!expected.every(n=>rows.some(r=>r.table_name===n))||rows.some(r=>!['players','player_generation_receipts','event_effects'].includes(r.table_name)&&!expected.includes(r.table_name)))throw Error(playersBlocked);
  }finally{await c.end();}
 }
 const results=[];
 for(const database of ['bb_test','bb']){
  const c=factory(database);try{await c.connect();results.push(await migratePlayersOnClient(c,database,sessionId));}finally{await c.end();}
 }
 return results;
}
