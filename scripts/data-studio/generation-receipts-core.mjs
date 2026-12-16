import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
export const generationMigrationBlocked='GEN : migration du registre requise ou incompatible ; sauvegarde restaurable et GO explicite requis.';
const table='public.player_generation_receipts';
const ddl=await readFile(new URL('../../data/schema/player-generation-receipts-v1.sql',import.meta.url),'utf8');
const normalize=s=>s.replace(/::text|::integer|::uuid|[\s()]+/g,'');
const columns=[['id','uuid',true,null],['token_hash','text',true,null],['digest','text',true,null],['player_ids','uuid[]',true,null],['created_at','timestamp with time zone',true,'CURRENT_TIMESTAMP']];
const checks=[
 ['player_generation_receipts_token_hash_check',"token_hash ~ '^[0-9a-f]{64}$'"],
 ['player_generation_receipts_digest_check',"digest ~ '^[0-9a-f]{64}$'"],
 ['player_generation_receipts_player_ids_check','cardinality(player_ids) >= 1 AND cardinality(player_ids) <= 1000 AND array_ndims(player_ids) = 1 AND array_position(player_ids,NULL) IS NULL']
];
export async function inspectGenerationReceipts(c,database){
 if(!['bb','bb_test'].includes(database))return 'incompatible';
 const {rows:[rel]}=await c.query("SELECT relkind,pg_get_userbyid(relowner) AS owner FROM pg_class WHERE oid=to_regclass($1)",[table]);
 if(!rel)return 'absent';
 if(rel.relkind!=='r'||rel.owner!=='bb_owner')return 'incompatible';
 const {rows:cols}=await c.query("SELECT a.attname AS name,format_type(a.atttypid,a.atttypmod) AS type,a.attnotnull AS required,pg_get_expr(d.adbin,d.adrelid) AS def FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=$1::regclass AND a.attnum>0 AND NOT a.attisdropped ORDER BY a.attnum",[table]);
 if(!isDeepStrictEqual(cols.map(x=>[x.name,x.type,x.required,x.def]),columns))return 'incompatible';
 const {rows:cons}=await c.query("SELECT conname AS name,contype AS type,convalidated AS valid,pg_get_expr(conbin,conrelid) AS expr,conkey AS keys FROM pg_constraint WHERE conrelid=$1::regclass AND contype<>'n'",[table]);
 if(cons.length!==4||!cons.some(x=>x.type==='p'&&x.valid&&String(x.keys)==='1')||!checks.every(([name,expr])=>cons.some(x=>x.name===name&&x.type==='c'&&x.valid&&normalize(x.expr)===normalize(expr))))return 'incompatible';
 const role=database==='bb'?'bb_app':'bb_test',other=database==='bb'?'bb_test':'bb_app';
 const {rows:[acl]}=await c.query("SELECT has_table_privilege($1,$3,'SELECT') AND has_table_privilege($1,$3,'INSERT') AND NOT has_table_privilege($1,$3,'UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') AND NOT has_table_privilege($2,$3,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') AS valid, NOT EXISTS(SELECT 1 FROM pg_class x CROSS JOIN LATERAL aclexplode(coalesce(x.relacl,acldefault('r',x.relowner))) a WHERE x.oid=$3::regclass AND (a.grantee=0 OR a.is_grantable AND a.grantee<>x.relowner OR a.grantee NOT IN (x.relowner,(SELECT oid FROM pg_roles WHERE rolname=$1)))) AS strict",[role,other,table]);
 return acl?.valid&&acl?.strict?'ready':'incompatible';
}
export async function migrateGenerationReceipts(factory,sessionId,{backupVerified=false,authorized=false}={}){
 if(!backupVerified||!authorized||!sessionId)throw Error(generationMigrationBlocked);
 // Validate the entire pair before writing either database; no implicit approval.
 const {assertMigrationIdentity}=await import('./sponsors-images-core.mjs');
 const {inspectPlayers}=await import('./players-core.mjs');
 for(const database of ['bb_test','bb']){
  const c=factory(database);try{await c.connect();await assertMigrationIdentity(c,database,sessionId);
   if(await inspectPlayers(c,database)!=='ready'||await inspectGenerationReceipts(c,database)==='incompatible')throw Error(generationMigrationBlocked);
  }finally{await c.end();}
 }
 for(const database of ['bb_test','bb']){
  const c=factory(database);try{await c.connect();await assertMigrationIdentity(c,database,sessionId);
   if(await inspectGenerationReceipts(c,database)==='absent')await c.query(ddl);
   if(await inspectGenerationReceipts(c,database)!=='ready')throw Error(generationMigrationBlocked);
  }finally{await c.end();}
 }
 return ['ready','ready'];
}
