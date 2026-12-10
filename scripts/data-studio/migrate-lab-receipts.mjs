import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
export async function migrateLabReceipts(sessionId){
 const secrets=await readCredentials(),{Client}=(await import('pg')).default;
 const c=new Client({...connectionOptions('owner',secrets),database:'bb_test'});
 try{
  await c.connect();await c.query('BEGIN');
  const {rows}=await c.query("SELECT current_database() AS database,current_user AS role,btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id");
  if(rows[0]?.database!=='bb_test'||rows[0]?.role!=='bb_owner'||rows[0]?.id!==sessionId)throw Error('BB-LAB: identite incorrecte');
  await c.query('SELECT pg_advisory_xact_lock(55433,5)');
  await c.query("ALTER TABLE public.sim_inventory ADD COLUMN IF NOT EXISTS consumption_receipts jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(consumption_receipts)='object')");
  await c.query('COMMIT');
 }catch(e){try{await c.query('ROLLBACK');}catch{}throw e;}finally{await c.end();}
}
