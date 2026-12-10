import {connectionOptions,readCredentials} from '../../src/data-studio/database.mjs';
const tables=["triggers","conditions","resolutions","effects","events","sponsors","objectives","items"];
export async function migrateCreationDates(sessionId){
 const secrets=await readCredentials(),{Client}=(await import('pg')).default;
 for(const database of ['bb_test','bb']){
  const c=new Client({...connectionOptions('owner',secrets),database});
  try{
   await c.connect();await c.query('BEGIN');
   const {rows}=await c.query("SELECT current_database() AS database,current_user AS role,btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id");
   if(rows[0]?.database!==database||rows[0]?.role!=='bb_owner'||rows[0]?.id!==sessionId)throw Error('BB-DATA : identite incorrecte');
   await c.query('SELECT pg_advisory_xact_lock(55433,5)');
   await c.query("SET LOCAL lock_timeout='5s'");
   const columns=(await c.query("SELECT table_name,data_type,column_default FROM information_schema.columns WHERE table_schema='public' AND column_name='created_at' AND table_name=ANY($1::text[])",[tables])).rows;
   for(const table of tables){
    const col=columns.find(x=>x.table_name===table);
    if(col&&col.data_type!=='timestamp with time zone')throw Error('Type de date inattendu : '+table);
    if(!col)await c.query('ALTER TABLE public.'+table+' ADD COLUMN created_at timestamptz');
    if(!col||col.column_default!=='CURRENT_TIMESTAMP')await c.query('ALTER TABLE public.'+table+' ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP');
   }
   await c.query('COMMIT');
  }catch(e){try{await c.query('ROLLBACK');}catch{}throw e;}finally{await c.end();}
 }
}
