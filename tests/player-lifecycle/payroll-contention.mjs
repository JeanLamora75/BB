// Local only. Uses two independent psql sessions; no committed writes.
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const exe=resolve('pgsql/bin/psql.exe');
const args=['-X','-qAt','-w','-h','127.0.0.1','-p','55433','-U','bb_owner','-d','bb','-v','ON_ERROR_STOP=1'];
function session(){
 const child=spawn(exe,args,{stdio:['pipe','pipe','pipe']});
 let output='',errors='',closed=false;
 child.stdout.on('data',b=>output+=b);
 child.stderr.on('data',b=>errors+=b);
 child.on('error',e=>{errors+=e.message;closed=true;});
 child.on('exit',()=>closed=true);
 return {send:s=>child.stdin.write(s+'\n'),async wait(marker){
  const deadline=Date.now()+10000;
  while(!output.includes(marker)){
   if(closed||Date.now()>deadline)throw Error('psql did not reach '+marker+': '+errors);
   await new Promise(r=>setTimeout(r,25));
  }
  return output;
 },close(){child.stdin.end();child.kill();}};
}
const a=session(),b=session();
try{
 a.send("BEGIN; SELECT id AS cid FROM bb_game.clubs WHERE initialized_at IS NOT NULL ORDER BY id LIMIT 1 \\gset");
 a.send("SELECT id FROM bb_game.clubs WHERE id=:'cid'::uuid FOR UPDATE;");
 a.send("\\echo LOCK_READY :cid");
 const output=await a.wait('LOCK_READY ');
 const cid=output.match(/LOCK_READY ([0-9a-f-]{36})/i)?.[1];
 assert.ok(cid,'Initialized club required');
 b.send("BEGIN; SET LOCAL lock_timeout='500ms';");
 b.send("DO $$ BEGIN PERFORM bb_game.settle_payroll('"+cid+"'::uuid,2,50,168); RAISE EXCEPTION 'Payroll bypassed club lock'; EXCEPTION WHEN lock_not_available THEN RAISE NOTICE 'Expected lock contention'; END $$;");
 b.send("ROLLBACK;");
 b.send("\\echo CONTENTION_OK");
 await b.wait('CONTENTION_OK');
 a.send("ROLLBACK;");
 a.send("\\echo RELEASED");
 await a.wait('RELEASED');
 b.send("BEGIN; SET LOCAL lock_timeout='2s'; SELECT bb_game.settle_payroll('"+cid+"'::uuid,2,50,168); ROLLBACK;");
 b.send("\\echo RETRY_OK");
 await b.wait('RETRY_OK');
 console.log('PASS: payroll respects club lock and can retry after release; all writes rolled back');
}finally{a.close();b.close();}
