import { lstat, readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
async function stat(p) { try { return await lstat(p); } catch(e) { if(e.code==='ENOENT') return null; throw e; } }
async function safe(p, kind) {
  const parent=dirname(p); if(parent!==p) {const s=await safe(parent,'dir'); if(!s)return null;}
  const s=await stat(p); if(!s)return null;
  if(s.isSymbolicLink() || (kind==='dir' ? !s.isDirectory() : !s.isFile() || s.nlink!==1))throw Error('unsafe path');
  return s;
}
const blocked=code=>({blocked:true,code});
export async function inspectRuntime(root,spec){
  root=resolve(root);
  try {
    if(!await safe(root,'dir'))return {blocked:false,code:'BB-PG-002',binaries:'missing',archive:'missing',cluster:'missing'};
    const config=join(root,'config'), data=join(root,'pgdata'), binaries=join(root,'postgresql'), archives=join(root,'archives');
    if(await stat(join(root,'preparation.lock')))return blocked('BB-PG-013');
    for(const dir of [config,data,binaries,archives,join(root,'staging'),join(root,'cluster-staging'),join(root,'logs'),join(root,'recovery')])await safe(dir,'dir');
    for(const p of [join(config,'initializing.json'),join(config,'initdb-password.tmp'),join(root,'cluster-staging')])if(await stat(p))return blocked('BB-PG-005');
    for(const [dir,prefix] of [[config,'probe-'],[archives,'download-'],[join(root,'staging'),'extract-']])if(await safe(dir,'dir')&&(await readdir(dir)).some(n=>n.startsWith(prefix)))return blocked('BB-PG-005');
    const archive=await safe(join(archives,spec.archiveName),'file');
    const hasBin=await safe(binaries,'dir');
    if(hasBin)for(const n of ['postgres','initdb','pg_ctl','pg_isready','pg_controldata','psql']){const f=await safe(join(binaries,'bin',n+'.exe'),'file');if(!f?.size)return blocked('BB-PG-002');}
    const hasData=await safe(data,'dir'), manifest=await safe(join(config,'runtime.json'),'file'), credentials=await safe(join(config,'credentials.json'),'file');
    if(hasData||manifest||credentials){
      if(!hasData||!manifest||!credentials||!hasBin)return blocked('BB-PG-005');
      const marker=join(data,'.bb-cluster-id'),version=join(data,'PG_VERSION');
      if(!await safe(marker,'file')||!await safe(version,'file'))return blocked('BB-PG-005');
      const m=JSON.parse(await readFile(join(config,'runtime.json'),'utf8'));
      if((await readFile(version,'utf8')).trim()!==String(spec.major)||m.major!==spec.major)return blocked('BB-PG-006');
      if(m.format!==1||m.state!=='ready'||m.host!==spec.host||m.port!==spec.port||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(m.id)||(await readFile(marker,'utf8')).trim()!==m.id)return blocked('BB-PG-005');
      if(await stat(join(data,'postmaster.pid')))await safe(join(data,'postmaster.pid'),'file');
    }
    return {blocked:false,code:'BB-PG-OK',binaries:hasBin?'present':'missing',archive:archive?'present':'missing',cluster:hasData?'present':'missing'};
  }catch{return blocked('BB-PG-012');}
}
