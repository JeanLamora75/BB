import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.GEN_FINAL_CI!=='1')throw Error('Isolated CI only');
const pool=new pg.Pool({connectionString:process.env.GEN_APP_URL});
const db={query:(sql,args)=>pool.query(sql,args),transaction:fn=>withTransaction(pool,fn),check:async()=>{const {rows:[v]}=await pool.query('SELECT current_user AS role,current_database() AS database');if(v.role!=='bb_test'||v.database!=='bb_test')throw Error('Wrong identity');return v;},close:()=>pool.end()};
const studio=await startDataStudio({port:Number(process.argv[2]),db,portraitExperimental:false});
console.log('READY '+process.pid+' '+studio.url);
process.on('SIGTERM',async()=>{await studio.close();process.exit(0);});
