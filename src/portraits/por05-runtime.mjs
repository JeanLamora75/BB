// CA91: independent resource verification and local association credentials.
import {open,lstat,realpath,mkdir,readdir} from 'node:fs/promises';
import {constants} from 'node:fs';
import {join,resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomBytes} from 'node:crypto';
import {hostname,platform,arch,release} from 'node:os';
const repository=fileURLToPath(new URL('../../',import.meta.url));
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const within=(a,b)=>{const r=relative(a,b);return !r||(!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep));};
async function safeRead(path,max=64*1024*1024){
 const s=await lstat(path);
 if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.size>max||await realpath(path)!==path)throw Error('unsafe resource');
 const fd=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
 try{
  const a=await fd.stat();if(a.dev!==s.dev||a.ino!==s.ino||a.nlink!==1||a.size!==s.size)throw Error('changed');
  const bytes=Buffer.alloc(a.size+1);let n=0;
  while(n<bytes.length){const {bytesRead}=await fd.read(bytes,n,bytes.length-n,n);if(!bytesRead)break;n+=bytesRead;}
  const b=await fd.stat();if(n!==a.size||b.mtimeMs!==a.mtimeMs||b.ctimeMs!==a.ctimeMs||b.nlink!==1||await realpath(path)!==path)throw Error('changed');
  return bytes.subarray(0,n);
 }finally{await fd.close();}
}
const digest=b=>createHash('sha256').update(b).digest('hex');
async function ensureCache(root,repo){
 if(!isAbsolute(root)||resolve(root)!==root||within(repo,root)||within(root,repo))throw Error('unsafe cache');
 await mkdir(root,{recursive:true,mode:0o700});
 if(await realpath(root)!==root||!(await lstat(root)).isDirectory())throw Error('unsafe cache');
 const marker=join(root,'.bb-portrait-cache-v1');
 try{if((await safeRead(marker,64)).toString()!=='BB-POR04-v1')throw Error('marker');}
 catch(e){
  if(e.code!=='ENOENT'||(await readdir(root)).length)throw e;
  try{const fd=await open(marker,'wx',0o600);try{await fd.writeFile('BB-POR04-v1');await fd.sync();}finally{await fd.close();}}
  catch(e){if(e.code!=='EEXIST')throw e;}
  if((await safeRead(marker,64)).toString()!=='BB-POR04-v1')throw Error('marker');
 }
}
export async function localAssociationSecret(cacheRoot,{repo=repository}={}){
 try{
  await ensureCache(cacheRoot,await realpath(repo));
  const path=join(cacheRoot,'.bb-por05-association-secret-v1');
  async function load(){
   const s=await lstat(path);
   if(process.platform!=='win32'&&((s.mode&0o077)!==0||(typeof process.getuid==='function'&&s.uid!==process.getuid())))throw Error('secret permissions');
   const value=(await safeRead(path,64)).toString('ascii');if(!hex(value))throw Error('secret format');return value;
  }
  try{return await load();}catch(e){if(e.code!=='ENOENT')throw e;}
  try{const fd=await open(path,'wx',0o600);try{await fd.writeFile(randomBytes(32).toString('hex'));await fd.sync();}finally{await fd.close();}}
  catch(e){if(e.code!=='EEXIST')throw e;}
  return await load();
 }catch{return null;}
}
async function tree(root,rel,entries){
 const dir=join(root,rel);if(await realpath(dir)!==dir)throw Error('unsafe directory');
 for(const item of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
  if(item.name==='__pycache__'||item.name.endsWith('.pyc'))continue;
  const name=rel+'/'+item.name;
  if(item.isSymbolicLink())throw Error('unsafe tree');
  if(item.isDirectory())await tree(root,name,entries);
  else if(item.isFile()&&item.name.endsWith('.py'))entries.push([name,digest(await safeRead(join(root,name)))]);
 }
}
export async function effectiveResourceEpoch(player,{repo=repository,runtimeIdentity}={}){
 try{
  const root=await realpath(repo),p=player?.portrait_config?.provenance;
  if(!hex(p?.catalogueSha256)||!hex(p?.resourceManifestSha256)||!runtimeIdentity)return null;
  const base='docs/architecture/por01/bundle/';
  const catalogue=base+'catalogue-'+p.catalogueSha256+'.json',manifest=base+'manifest-'+p.resourceManifestSha256+'.json';
  const c=await safeRead(join(root,catalogue)),m=await safeRead(join(root,manifest));
  // Archives use their canonical JSON digest, validated by Python on projection.
  // Include exact archive bytes and verify every declared resource against its digest.
  const entries=[[catalogue,digest(c)],[manifest,digest(m)]];
  const resources=JSON.parse(m.toString()).resources;
  if(!resources||typeof resources!=='object'||Array.isArray(resources)||!Object.keys(resources).length)return null;
  for(const name of Object.keys(resources).sort()){
   if(!hex(resources[name])||name.includes('\\')||name.split('/').some(x=>!x||x==='.'||x==='..')||isAbsolute(name))return null;
   const path=join(root,...name.split('/'));if(!within(root,path))return null;
   const actual=digest(await safeRead(path));if(actual!==resources[name])return null;
   entries.push([name,actual]);
  }
  await tree(root,'scripts/portraits/v2',entries);
  return digest(Buffer.from(JSON.stringify(['POR05-epoch-v1',runtimeIdentity,hostname(),platform(),arch(),release(),entries])));
 }catch{return null;}
}
