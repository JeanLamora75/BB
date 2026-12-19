import {readFile} from 'node:fs/promises';
import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
export async function migrateDomainV2(sessionId){
 const sql=await readFile(new URL('../../data/schema/domain-v2.sql',import.meta.url),'utf8');
 const labSql=await readFile(new URL('../../data/schema/lab-v2.sql',import.meta.url),'utf8');
 const secrets=await readCredentials(),{Client}=(await import('pg')).default;
 for(const database of ['bb_test','bb']){
  const c=new Client({...connectionOptions('owner',secrets),database});
  try{
   await c.connect();await c.query('BEGIN');
   const {rows}=await c.query("SELECT current_database() AS database,current_user AS role,btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id");
   if(rows[0]?.database!==database||rows[0]?.role!=='bb_owner'||rows[0]?.id!==sessionId)throw Error('BB-DOMAIN : identité incorrecte');
   await c.query('SELECT pg_advisory_xact_lock(55433,5)');
   await c.query("SET LOCAL lock_timeout='5s'");
   await c.query(sql);
   const role=database==='bb'?'bb_app':'bb_test';
   await c.query('GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_effects TO '+role);
   if(database==='bb_test')await c.query(labSql);
   const report=await c.query('SELECT (SELECT count(*) FROM public.effects WHERE archived) AS effects,(SELECT count(*) FROM public.conditions WHERE archived) AS conditions');
   await c.query('COMMIT');
   console.log('[BB-DOMAIN] '+database+' : définitions à corriger (effets '+report.rows[0].effects+', conditions '+report.rows[0].conditions+')');
  }catch(e){try{await c.query('ROLLBACK');}catch{}throw e;}finally{await c.end();}
 }
}
