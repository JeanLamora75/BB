import { randomBytes, randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

async function info(p) { try { return await lstat(p); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } }
async function directory(p, create = false) {
  const parent = dirname(p);
  if (parent !== p) await directory(parent, create);
  let s = await info(p);
  if (!s && create) { try { await mkdir(p, {mode:0o700}); } catch(e) { if(e.code !== 'EEXIST') throw e; } s = await info(p); }
  if (!s?.isDirectory() || s.isSymbolicLink()) throw Error('unsafe directory');
}
async function regular(p) {
  const s = await info(p);
  if (!s?.isFile() || s.isSymbolicLink() || s.nlink !== 1) throw Error('unsafe file');
  return s;
}
async function json(p) { await regular(p); return JSON.parse(await readFile(p,'utf8')); }
async function writeNew(p, value) { await writeFile(p, value, {flag:'wx',mode:0o600}); }
const roles = ['bb_owner','bb_app','bb_test'];
function validateSecrets(s) {
  if (!s || Object.keys(s).length !== roles.length || roles.some(r=>typeof s[r]!=='string'||!/^[a-f0-9]{64}$/.test(s[r])) || new Set(roles.map(r=>s[r])).size!==roles.length) throw Error('invalid credentials');
}
function validateManifest(m,spec) {
  if (!m || m.format!==1 || m.state!=='ready' || m.major!==spec.major || m.host!==spec.host || m.port!==spec.port || !/^[a-f0-9-]{36}$/.test(m.id)) throw Error('invalid cluster manifest');
}
async function verifyCluster(p,m,spec) {
  await directory(p);
  const marker=join(p,'.bb-cluster-id'); await regular(marker);
  const version=join(p,'PG_VERSION'); await regular(version);
  if ((await readFile(marker,'utf8')).trim()!==m.id || (await readFile(version,'utf8')).trim()!==String(spec.major)) throw Error('cluster identity or version mismatch');
}
// All mutating callers must hold the shared preparation lock.
export async function prepareClusterCore(root,spec,{initialize,protect,protectFile=async()=>{},verifyOnly=false}) {
  if(typeof initialize!=='function'||typeof protect!=='function') throw Error('missing adapter');
  root=resolve(root); await directory(root,true);
  const lock=join(root,'preparation.lock'), handle=await open(lock,'wx',0o600);
  try {
    const config=join(root,'config'), pgdata=join(root,'pgdata'), manifest=join(config,'runtime.json'), secretFile=join(config,'credentials.json'), pending=join(config,'initializing.json'), stage=join(root,'cluster-staging');
    
    if(await info(pending)||await info(stage)) throw Error('interrupted preparation: manual diagnosis required');
    if(await info(pgdata)||await info(manifest)||await info(secretFile)) {
      if(!await info(pgdata)||!await info(manifest)||!await info(secretFile)) throw Error('incomplete cluster: manual diagnosis required');
      await directory(config); await protect(config,'verify');
      const m=await json(manifest); validateManifest(m,spec); validateSecrets(await json(secretFile)); await verifyCluster(pgdata,m,spec);
      return {id:m.id,created:false};
    }
    if(verifyOnly) throw Error('existing cluster required');
    await directory(config,true); await protect(config,'create');
    const m={format:1,state:'ready',id:randomUUID(),major:spec.major,host:spec.host,port:spec.port};
    const secrets=Object.fromEntries(roles.map(r=>[r,randomBytes(32).toString('hex')]));
    await writeNew(pending,JSON.stringify({id:m.id,state:'initializing'}));
    await protectFile(pending);
    await writeNew(secretFile,JSON.stringify(secrets));
    await protectFile(secretFile);
    await directory(stage,true); await protect(stage,'create');
    const pwfile=join(config,'initdb-password.tmp');
    await writeNew(pwfile,secrets.bb_owner+'\n');
    await protectFile(pwfile);
    try { await initialize({data:stage,pwfile}); } catch { throw Error('initdb failed; preparation preserved'); }
    finally { await unlink(pwfile); }
    const version=join(stage,'PG_VERSION'); await regular(version);
    if((await readFile(version,'utf8')).trim()!==String(spec.major)) throw Error('unexpected initialized version');
    await writeNew(join(stage,'.bb-cluster-id'),m.id+'\n');
    if(await info(pgdata)) throw Error('cluster already exists');
    await rename(stage,pgdata);
    await writeNew(manifest,JSON.stringify(m,null,2)+'\n');
    await protectFile(manifest);
    await unlink(pending);
    return {id:m.id,created:true};
  } finally { await handle.close(); await unlink(lock); }
}
