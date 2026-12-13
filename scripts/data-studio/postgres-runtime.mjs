import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { createServer } from 'node:net';
import { lstat, readFile, mkdir, open, unlink, mkdtemp, rm, writeFile, rename } from 'node:fs/promises';
import { dirname, join, resolve, isAbsolute } from 'node:path';
import { distribution, runtimePaths } from './postgres-contract.mjs';
import { createLifecycle } from './lifecycle-core.mjs';
import { recoverPostmasterResidue,samePidSnapshot } from './postgres-recovery.mjs';
const exec=promisify(execFile);
async function info(p){try{return await lstat(p);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function directory(p){const parent=dirname(p);if(parent!==p)await directory(parent);const s=await info(p);if(!s?.isDirectory()||s.isSymbolicLink())throw Error('unsafe runtime directory');}
async function file(p){await directory(dirname(p));const s=await info(p);if(!s?.isFile()||s.isSymbolicLink()||s.nlink!==1)throw Error('unsafe runtime file');return p;}
async function read(p){return readFile(await file(p),'utf8');}
function pgEnv(){return {...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k))),LC_ALL:'C',LANG:'C'};}
function canonical(p){return resolve(p).toLowerCase();}
function pidLines(text){const lines=text.split(/\r?\n/);const pid=Number(lines[0]);if(!Number.isSafeInteger(pid)||pid<=0||!lines[1]||!/^\d+$/.test(lines[2])||!/^\d+$/.test(lines[3]))throw Error('invalid postmaster identity');return {pid,data:canonical(lines[1]),epoch:lines[2],port:Number(lines[3])};}
export const identityQuery=`SELECT json_build_object('id',btrim(pg_read_file('.bb-cluster-id'),chr(10)||chr(13)||chr(32)||chr(9)),'systemId',(pg_control_system()).system_identifier::text,'data',current_setting('data_directory'),'host',current_setting('listen_addresses'),'port',current_setting('port')::int,'major',current_setting('server_version_num')::int/10000,'started',extract(epoch from pg_postmaster_start_time())::text,'user',current_user,'pidFile',pg_read_file('postmaster.pid'));`;
// pg_ctl may spawn a server which outlives it. Do not pipe its stdio.
export function runControl(executable,args,{env,timeout=45000}={}){
  return new Promise((resolve,reject)=>{
    const child=spawn(executable,args,{env,windowsHide:true,stdio:'ignore',timeout});
    child.once('error',e=>{const error=Error('pg_ctl execution failed');if(/^[A-Z0-9_]{3,30}$/.test(e.code??''))error.code=e.code;reject(error);});
    child.once('exit',(code,signal)=>{
      if(code===0&&!signal)return resolve();
      const error=Error('pg_ctl operation failed or timed out');
      if(typeof code==='number')error.exitCode=code;
      reject(error);
    });
  });
}
// Interpret the native pg_ctl exit status, never localized console output.
export async function readControlStatus(run){
 try{await run();return 'running';}
 catch(e){
  if(e.exitCode===3)return 'stopped';
  const error=Error('uncertain status');
  error.bbDiagnostic='PG_CTL_STATUS_'+(Number.isInteger(e.exitCode)?e.exitCode:(/^[A-Z0-9_]{3,30}$/.test(e.code??'')?e.code:'UNCONFIRMED'));
  throw error;
 }
}
export function createPostgresRuntime(progress=()=>{}){
  if(process.platform!==distribution.platform||process.arch!==distribution.arch)throw Error('unsupported platform');
  const p=runtimePaths(), pidPath=join(p.pgdata,'postmaster.pid');
  async function command(name,args,options={}){
    const executable=await file(join(p.bin,name+'.exe'));
    try{return (await exec(executable,args,{env:pgEnv(),windowsHide:true,timeout:45000,maxBuffer:1024*1024,...options})).stdout;}
    catch(e){const error=Error(name+' failed');if(typeof e.code==='number')error.exitCode=e.code;throw error;}
  }
  async function controlStatus(){
    // Same native exit-code handling as start/stop. Avoid execFile pipe and
    // output-decoding differences on Windows; code 3 alone proves "stopped".
    const executable=await file(join(p.bin,'pg_ctl.exe'));
    return readControlStatus(()=>runControl(executable,['status','-D',p.pgdata],{env:pgEnv()}));
  }
  async function snapshot(){
    await file(pidPath);
    const stamp=s=>[s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');
    const before=await lstat(pidPath,{bigint:true});
    if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1n||before.size>4096n)throw Error('unsafe PID file');
    const text=await read(pidPath);
    const after=await lstat(pidPath,{bigint:true});
    if(!after.isFile()||after.isSymbolicLink()||after.nlink!==1n||stamp(before)!==stamp(after))throw Error('PID file changed');
    return {text,stamp:stamp(after)};
  }
  function processAbsent(pid){
    try{process.kill(pid,0);return false;}
    catch(e){return e.code==='ESRCH';}
  }
  const adapter={
    async locked(fn){await directory(p.root);const lock=join(p.root,'preparation.lock'),h=await open(lock,'wx',0o600);try{return await fn();}finally{await h.close();await unlink(lock);}},
    async inspect(){
      await directory(p.pgdata);await directory(p.config);await directory(p.bin);
      if(await info(join(p.config,'initializing.json'))||await info(join(p.root,'cluster-staging'))||await info(join(p.config,'initdb-password.tmp')))throw Error('interrupted preparation');
      const m=JSON.parse(await read(p.manifest));
      if(m.format!==1||m.state!=='ready'||m.major!==distribution.major||m.host!==distribution.host||m.port!==distribution.port||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(m.id))throw Error('invalid cluster manifest');
      if((await read(join(p.pgdata,'.bb-cluster-id'))).trim()!==m.id||(await read(join(p.pgdata,'PG_VERSION'))).trim()!==String(m.major))throw Error('local cluster identity mismatch');
      const control=await command('pg_controldata',['-D',p.pgdata]);const systemId=control.match(/^Database system identifier:\s*(\d+)\s*$/m)?.[1];if(!systemId)throw Error('cluster system identifier unavailable');
      return {id:m.id,systemId,data:canonical(p.pgdata),host:m.host,port:m.port,major:m.major};
    },
    async status(){
      const state=await controlStatus();
      if(state==='running'){await file(pidPath);return state;}
      if(await info(pidPath)){await file(pidPath);return 'pid-residue';}
      return state;
    },
    async recoverResidue(expected){
      const current=await adapter.inspect();
      if(JSON.stringify(current)!==JSON.stringify(expected))throw Error('local cluster identity changed');
      await recoverPostmasterResidue({
        snapshot,controlStatus,processAbsent,portFree:adapter.portFree,
        async archive(first){
          const backup=join(p.pgdata,'postmaster.pid.stale.'+randomUUID());
          if(await info(backup)||!samePidSnapshot(first,await snapshot()))throw Error('residual PID changed');
          await rename(pidPath,backup);
        }
      },expected,value=>isAbsolute(value)?canonical(value):null);
    },
    async portFree(e){return new Promise(resolve=>{const s=createServer();s.once('error',()=>resolve(false));s.listen({host:e.host,port:e.port,exclusive:true},()=>s.close(err=>resolve(!err)));});},
    async start(e){
      if(await info(pidPath))throw Error('postmaster identity already exists');
      if(!await info(p.logs))await mkdir(p.logs,{mode:0o700});await directory(p.logs);if(await info(p.log))await file(p.log);
      await runControl(await file(join(p.bin,'pg_ctl.exe')),['start','-D',p.pgdata,'-l',p.log,'-o','-h '+e.host+' -p '+e.port,'-w','-t','30'],{env:pgEnv()});
    },
    async probe(e){
      const local=pidLines(await read(pidPath));if(local.data!==e.data||local.port!==e.port)throw Error('local postmaster identity mismatch');
      const credentials=JSON.parse(await read(join(p.config,'credentials.json')));if(!/^[a-f0-9]{64}$/.test(credentials.bb_owner??''))throw Error('invalid owner credentials');
      const dir=await mkdtemp(join(p.config,'probe-'));const pass=join(dir,'pgpass');
      try{
        await writeFile(pass,`${e.host}:${e.port}:postgres:bb_owner:${credentials.bb_owner}\n`,{flag:'wx',mode:0o600});
        const out=await command('psql',['-X','-qAt','-w','-v','ON_ERROR_STOP=1','-h',e.host,'-p',String(e.port),'-U','bb_owner','-d','postgres','-c',identityQuery],{env:{...pgEnv(),PGPASSFILE:pass,PGCONNECT_TIMEOUT:'5'}});
        const a=JSON.parse(out.trim()),remote=pidLines(a.pidFile),after=pidLines(await read(pidPath));
        if(a.user!=='bb_owner'||JSON.stringify(local)!==JSON.stringify(remote)||JSON.stringify(local)!==JSON.stringify(after))throw Error('postmaster identity mismatch');
        return {id:a.id,systemId:a.systemId,data:canonical(a.data),host:a.host,port:a.port,major:a.major,pid:local.pid,pidEpoch:local.epoch,started:a.started};
      }catch{throw Error('authenticated identity probe failed');}finally{await rm(dir,{recursive:true,force:true});}
    },
    async stop(e,actual){const local=pidLines(await read(pidPath));if(local.pid!==actual.pid||local.epoch!==actual.pidEpoch||local.data!==e.data||local.port!==e.port)throw Error('postmaster identity changed');await runControl(await file(join(p.bin,'pg_ctl.exe')),['stop','-D',p.pgdata,'-m','fast','-w','-t','30'],{env:pgEnv()});}
  };
  return createLifecycle(adapter,progress);
}
