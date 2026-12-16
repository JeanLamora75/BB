import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile,mkdir,lstat,realpath,rm} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import pg from 'pg';
import {distribution,runtimePaths} from '../scripts/data-studio/postgres-contract.mjs';
import {prepareBinaries} from '../scripts/data-studio/postgres-archive.mjs';
import {prepareCluster} from '../scripts/data-studio/postgres-config.mjs';
import {createPostgresRuntime} from '../scripts/data-studio/postgres-runtime.mjs';
import {diagnose} from '../scripts/data-studio/postgres-doctor.mjs';
import {prepareDataStudio} from '../scripts/data-studio/prepare-data-studio.mjs';
import {launch} from '../scripts/data-studio/launcher-core.mjs';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {connectionOptions,readCredentials,createDatabase} from '../src/data-studio/database.mjs';
import {migrateGenerationReceipts,inspectGenerationReceipts} from '../scripts/data-studio/generation-receipts-core.mjs';
import {inspectPlayers} from '../scripts/data-studio/players-core.mjs';
import {assertPrivateDirectory,assertPrivateFile} from '../src/portraits/por05-permissions.mjs';
if(process.platform!=='win32'||process.arch!=='x64'||process.env.GITHUB_ACTIONS!=='true'||process.env.GEN_WIN_CI!=='1'||process.env.RUNNER_ENVIRONMENT!=='github-hosted')throw Error('Isolated hosted Windows CI only');
const project=fileURLToPath(new URL('../',import.meta.url));
assert.equal(resolve(project).toLowerCase(),resolve(process.env.GITHUB_WORKSPACE).toLowerCase());
const p=runtimePaths(),exec=promisify(execFile);
await assert.rejects(lstat(p.root),e=>e.code==='ENOENT');
const work=join(p.root,'gen-win-qualification');
const powershell=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
const runPS=async(script,extra={})=>{
 const env={...process.env,...extra};
 for(const k of Object.keys(env))if(k.toLowerCase()==='psmodulepath')delete env[k];
 env.PSModulePath=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','Modules');
 return exec(powershell,['-NoProfile','-NonInteractive','-Command',script],{env,windowsHide:true,timeout:120000});
};
let runtime,session,secrets,factory;
const withClient=async(database,fn)=>{const c=factory(database);try{await c.connect();return await fn(c);}finally{await c.end();}};
const snapshot=async c=>(await c.query("SELECT row_to_json(p)::text AS value FROM public.players p ORDER BY id")).rows.map(x=>x.value);
async function nativeTool(name,args,database){
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k)));
 Object.assign(env,{PGHOST:distribution.host,PGPORT:String(distribution.port),PGUSER:'bb_owner',PGDATABASE:database,PGPASSWORD:secrets.bb_owner,PGCONNECT_TIMEOUT:'5'});
 // Never print environment or child command error contents containing credentials.
 try{await exec(join(work,name+'.exe'),args,{env,windowsHide:true,timeout:120000,maxBuffer:1024*1024});}
 catch(e){throw Error(name+' failed (exit '+String(e.code??'unknown')+')');}
}
try{
 await prepareBinaries({consent:true});
 await prepareCluster();
 runtime=createPostgresRuntime(console.log);session=await runtime.start();assert.equal(session.owned,true);
 secrets=await readCredentials();factory=database=>new pg.Client({...connectionOptions('owner',secrets),database});
 // Native authenticated start already compares system identifier, PID file, host, port and path.
 const manifest=JSON.parse(await readFile(p.manifest,'utf8'));
 assert.equal(session.id,manifest.id);
 await withClient('postgres',async c=>{
  const {rows:[v]}=await c.query("SELECT btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)) AS id,(pg_control_system()).system_identifier::text AS system_id,current_setting('data_directory') AS data,current_setting('port')::int AS port,current_setting('listen_addresses') AS host,current_setting('server_version_num')::int AS version");
  assert.equal(v.id,session.id);assert.equal(resolve(v.data).toLowerCase(),resolve(p.pgdata).toLowerCase());assert.equal(v.port,distribution.port);assert.equal(v.host,distribution.host);assert.equal(v.version,180007);assert.match(v.system_id,/^\d+$/);
 });
 console.log('PASS WIN02 native portable cluster authenticated identity');
 await prepareDataStudio(session,console.log);
 await mkdir(work);await assertPrivateDirectory(await realpath(work),{fresh:true});
 // Extract only backup tools from the exact verified distribution. No change to native runtime extraction.
 assert.equal(createHash('sha256').update(await readFile(p.archive)).digest('hex'),distribution.sha256);
 await runPS("$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::OpenRead($env:GEN_ARCHIVE); try { foreach($n in @('pg_dump.exe','pg_restore.exe')) { $e=$z.GetEntry('pgsql/bin/'+$n); if($null -eq $e){throw 'backup tool missing'}; [IO.Compression.ZipFileExtensions]::ExtractToFile($e,(Join-Path $env:GEN_WORK $n),$false) } } finally {$z.Dispose()}",{GEN_ARCHIVE:p.archive,GEN_WORK:work});
 // Windows loader resolves the verified native DLLs from PATH.
 process.env.PATH=p.bin+';'+process.env.PATH;
 const originals=new Map();
 for(const database of ['bb_test','bb']){
  await withClient(database,async c=>{
   assert.equal(await inspectPlayers(c,database),'ready');assert.equal(await inspectGenerationReceipts(c,database),'absent');
   await c.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value) VALUES ('WIN fixture','human','lineman','male',24,6,3,3,8,0)");
   originals.set(database,await snapshot(c));
  });
  const dump=join(work,database+'.dump');
  await nativeTool('pg_dump',['--format=custom','--no-password','--file',dump],database);
  await assertPrivateFile(await realpath(dump),{fresh:true});
  assert.ok((await lstat(dump)).size>0);
  const restored='gen_restore_'+database;
  await withClient('postgres',c=>c.query('CREATE DATABASE '+restored+' OWNER bb_owner'));
  try{
   await nativeTool('pg_restore',['--exit-on-error','--no-password','--dbname',restored,dump],restored);
   await withClient(restored,async c=>{
    assert.deepEqual(await snapshot(c),originals.get(database));
    assert.equal((await c.query("SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema='public' AND table_name='players'")).rows[0].n,44);
    assert.equal((await c.query("SELECT to_regclass('public.player_generation_receipts') AS ledger")).rows[0].ledger,null);
   });
  }finally{await withClient('postgres',c=>c.query('DROP DATABASE '+restored));}
 }
 console.log('PASS WIN03 real pg_dump and pg_restore both isolated databases, preserved player rows and schema');
 // Same authorization core as interactive CLI; CI explicitly authorizes only this isolated pair after restore.
 await assert.rejects(migrateGenerationReceipts(factory,session.id,{backupVerified:true}),/GO/);
 await migrateGenerationReceipts(factory,session.id,{backupVerified:true,authorized:true});
 for(const database of ['bb_test','bb'])await withClient(database,async c=>{
  assert.equal(await inspectGenerationReceipts(c,database),'ready');assert.equal(await inspectPlayers(c,database),'ready');assert.deepEqual(await snapshot(c),originals.get(database));
 });
 console.log('PASS WIN01 native guarded migration on Windows portable PostgreSQL');
 await runtime.stop();session=null;
 const result=await launch({inspect:diagnose,consent:async()=>false,cancelled:()=>false,prepareBinaries,prepareCluster,runtime:()=>createPostgresRuntime(console.log),prepareData:s=>prepareDataStudio(s,console.log),wait:async s=>{
  assert.equal(s.id,manifest.id);assert.equal(s.owned,true);
  const studio=await startDataStudio({port:0,portraitExperimental:false});
  try{const response=await fetch(new URL('/api/config',studio.url));assert.equal(response.status,200);const config=await response.json();assert.ok(config.token);}
  finally{await studio.close();}
  for(const [target,database,role] of [['app','bb','bb_app'],['test','bb_test','bb_test']]){
   const db=await createDatabase(target,{secrets});
   try{
    assert.deepEqual(await db.check(),{role,database});
    const id=randomUUID(),player=JSON.parse(originals.get(database)[0]).id;
    await db.query("INSERT INTO public.player_generation_receipts(id,token_hash,digest,player_ids) VALUES ($1,$2,$3,$4)",[id,'a'.repeat(64),'b'.repeat(64),[player]]);
    assert.equal((await db.query('SELECT id FROM public.player_generation_receipts WHERE id=$1',[id])).rows[0].id,id);
    for(const sql of ['UPDATE public.player_generation_receipts SET digest=digest','DELETE FROM public.player_generation_receipts WHERE false','TRUNCATE public.player_generation_receipts','DELETE FROM public.players WHERE false'])await assert.rejects(db.query(sql),e=>e.code==='42501');
   }finally{await db.close();}
   const foreign=new pg.Client({...connectionOptions(target,secrets),database:database==='bb'?'bb_test':'bb'});
   try{await assert.rejects(foreign.connect(),e=>e.code==='42501');}finally{await foreign.end().catch(()=>{});}
  }
 }});
 assert.equal(result,'stopped');
 console.log('PASS WIN04 native launcher core preparation, actual Studio HTTP, controlled shutdown');
 await prepareCluster({verifyOnly:true});
 // Corrupt only the fixture credentials ACL, confirm fail-closed, then restore exact original ACL.
 await runPS("$ErrorActionPreference='Stop'; $p=$env:GEN_SECRET; $a=Get-Acl -LiteralPath $p; $rule=[System.Security.AccessControl.FileSystemAccessRule]::new([System.Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'Read','Allow'); $a.AddAccessRule($rule); Set-Acl -LiteralPath $p -AclObject $a",{GEN_SECRET:join(p.config,'credentials.json')});
 try{await assert.rejects(prepareCluster({verifyOnly:true}),/BB-PG-012/);}
 finally{await assertPrivateFile(await realpath(join(p.config,'credentials.json')),{fresh:true});}
 await prepareCluster({verifyOnly:true});
 console.log('PASS WIN05 real separated application logins, denied cross-database access and mutations, native ACL rejection and restoration');
}finally{
 if(session?.owned)await runtime.stop();
 // Only the fresh CI-created root was allowed by the initial guard. No real cluster cleanup.
 await rm(work,{recursive:true,force:true});
}
