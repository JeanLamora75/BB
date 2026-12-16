// CA91: independent resource verification and local association credentials.
import {open,lstat,realpath,mkdir,readdir} from 'node:fs/promises';
import {constants} from 'node:fs';
import {join,resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomBytes} from 'node:crypto';
import {hostname,platform,arch,release} from 'node:os';
import {delimiter} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {assertPrivateDirectory,assertPrivateFile} from './por05-permissions.mjs';
const exec=promisify(execFile);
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
export async function ensureCache(root,repo=repository){
 repo=await realpath(repo);
 if(!isAbsolute(root)||resolve(root)!==root||within(repo,root)||within(root,repo))throw Error('unsafe cache');
 let fresh=false;
 if(process.platform==='win32'){
  // Nonrecursive mkdir proves this exact leaf was created by this invocation.
  // Its parent must already exist; do not take ownership of existing paths.
  try{await mkdir(root,{mode:0o700});fresh=true;}catch(e){if(e.code!=='EEXIST')throw e;}
 }else{fresh=(await mkdir(root,{recursive:true,mode:0o700}))!==undefined;}
 const ownerEvidence=await assertPrivateDirectory(root,{fresh});
 // Existing runtime credentials must not inherit broader permissions.
 for(const name of ['.bb-por05-association-secret-v1','.bb-por05-runtime-v1.json','.bb-por05-associations-v1.json']){
  const path=join(root,name);
  try{await assertPrivateFile(path);}catch(e){if(e.code!=='ENOENT')throw e;}
 }
 const marker=join(root,'.bb-portrait-cache-v1');
 try{if((await safeRead(marker,64)).toString()!=='BB-POR04-v1')throw Error('marker');}
 catch(e){
  if(e.code!=='ENOENT'||(await readdir(root)).length)throw e;
  try{const fd=await open(marker,'wx',0o600);try{await fd.writeFile('BB-POR04-v1');await fd.sync();}finally{await fd.close();}}
  catch(e){if(e.code!=='EEXIST')throw e;}
  if((await safeRead(marker,64)).toString()!=='BB-POR04-v1')throw Error('marker');
 }
 return ownerEvidence;
}
export async function localAssociationSecret(cacheRoot,{repo=repository}={}){
 try{
  await ensureCache(cacheRoot,await realpath(repo));
  const path=join(cacheRoot,'.bb-por05-association-secret-v1');
  async function load(){
   await assertPrivateFile(path);
   const value=(await safeRead(path,64)).toString('ascii');if(!hex(value))throw Error('secret format');return value;
  }
  try{return await load();}catch(e){if(e.code!=='ENOENT')throw e;}
  try{const fd=await open(path,'wx',0o600);try{if(process.platform==='win32')await assertPrivateFile(path,{fresh:true});await fd.writeFile(randomBytes(32).toString('hex'));await fd.sync();}finally{await fd.close();}}
  catch(e){if(e.code!=='EEXIST')throw e;}
  return await load();
 }catch{return null;}
}
async function tree(root,rel,entries,historicalProof=null){
 const dir=join(root,rel);if(await realpath(dir)!==dir)throw Error('unsafe directory');
 for(const item of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
  if(item.name==='__pycache__'||item.name.endsWith('.pyc'))continue;
  const name=rel+'/'+item.name;
  if(item.isSymbolicLink())throw Error('unsafe tree');
  if(name===historicalProof&&item.isFile())continue;
  if(item.isDirectory())await tree(root,name,entries,historicalProof);
  else if(item.isFile()&&item.name.endsWith('.py'))entries.push([name,digest(await safeRead(join(root,name)))]);
 }
}
// Share only concurrent verification, never reuse a completed integrity result.
const epochInFlight=new Map();
export async function effectiveResourceEpoch(player,{repo=repository,runtimeIdentity}={}){
 const p=player?.portrait_config?.provenance;
 if(!hex(p?.catalogueSha256)||!hex(p?.resourceManifestSha256)||!runtimeIdentity)return null;
 const key=JSON.stringify([resolve(repo),runtimeIdentity,p.catalogueSha256,p.resourceManifestSha256]);
 const existing=epochInFlight.get(key);
 if(existing)return existing;
 const pending=computeResourceEpoch(player,{repo,runtimeIdentity});
 epochInFlight.set(key,pending);
 try{return await pending;}finally{if(epochInFlight.get(key)===pending)epochInFlight.delete(key);}
}
async function computeResourceEpoch(player,{repo=repository,runtimeIdentity}={}){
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
  // The frozen POR01 manifest contains one historical test, never used for rendering.
  // Match the exact authenticated archive, not a path pattern or a caller flag.
  const historicalProof=p.resourceManifestSha256==='cffc28bb3bb9be95c3dff031210329fcc71057e170c2c6087f9d82e4d047b8f6'&&digest(m)===p.resourceManifestSha256
   ?'scripts/portraits/v2/tests/test_lab_equipment.py':null;
  const names=Object.keys(resources).filter(name=>name!==historicalProof).sort();
  // Bound concurrent disk reads; preserve deterministic epoch ordering.
  for(let offset=0;offset<names.length;offset+=16){
   const batch=await Promise.all(names.slice(offset,offset+16).map(async name=>{
    if(!hex(resources[name])||name.includes('\\')||name.split('/').some(x=>!x||x==='.'||x==='..')||isAbsolute(name))throw Error('unsafe resource name');
    const path=join(root,...name.split('/'));if(!within(root,path))throw Error('unsafe resource path');
    const actual=digest(await safeRead(path));if(actual!==resources[name])throw Error('resource digest mismatch');
    return [name,actual];
   }));
   entries.push(...batch);
  }
  await tree(root,'scripts/portraits/v2',entries,historicalProof);
  return digest(Buffer.from(JSON.stringify(['POR05-epoch-v1',runtimeIdentity,hostname(),platform(),arch(),release(),entries])));
 }catch{return null;}
}

// Runtime identity is established from the actual configured interpreter when available.
// A stored, authenticated attestation permits cold restart when that interpreter fails,
// but only while its executable and recorded runtime files still match.
import {createHmac,timingSafeEqual} from 'node:crypto';
import {rename,unlink} from 'node:fs/promises';
const probe = [
 'import sys, platform, zlib, json, pathlib, PIL, PIL._imaging, PIL.features',
 'files = [sys.executable, PIL.__file__, PIL._imaging.__file__] + ([zlib.__file__] if getattr(zlib,"__file__",None) else [])',
 'print(json.dumps({"identity":[platform.python_version(),PIL.__version__,zlib.ZLIB_RUNTIME_VERSION,platform.platform(),PIL.features.version("webp"),PIL.features.version("zlib")],"files":files}))'
].join(';');
async function locate(python){
 const candidates=isAbsolute(python)?[python]:python.includes('/')||python.includes('\\')?[resolve(python)]:(process.env.PATH??'').split(delimiter).filter(Boolean).map(d=>join(d,python));
 for(const candidate of candidates)for(const path of process.platform==='win32'&&!candidate.toLowerCase().endsWith('.exe')?[candidate,candidate+'.exe']:[candidate]){
  try{const actual=await realpath(path);if((await lstat(actual)).isFile())return actual;}catch{}
 }
 return null;
}
export async function runtimeAttestation({cacheRoot,secret,python,repo=repository}){
 if(!hex(secret)||typeof python!=='string'||!python)return null;
 try{
  await ensureCache(cacheRoot,await realpath(repo));
  const executable=await locate(python);if(!executable)return null;
  const path=join(cacheRoot,'.bb-por05-runtime-v1.json');
  const mac=payload=>createHmac('sha256',Buffer.from(secret,'hex')).update(payload).digest('hex');
  async function fingerprint(files){
   if(!Array.isArray(files)||files.length<3||files.length>32)throw Error('runtime files');
   const values=[];
   for(const name of files){if(typeof name!=='string'||!isAbsolute(name))throw Error('runtime path');const real=await realpath(name);values.push([real,digest(await safeRead(real,256*1024*1024))]);}
   return values;
  }
  let result;
  try{
   const {stdout}=await exec(executable,['-B','-c',probe],{timeout:2500,maxBuffer:16384,windowsHide:true});
   const parsed=JSON.parse(stdout);const files=await fingerprint(parsed.files);
   if(files[0][0]!==executable||!Array.isArray(parsed.identity)||parsed.identity.length!==6)throw Error('identity');
   result={executable,identity:parsed.identity,files};
  }catch{
   if(process.platform==='win32')await assertPrivateFile(path);
   const envelope=JSON.parse((await safeRead(path,65536)).toString());
   if(typeof envelope.payload!=='string'||!hex(envelope.mac)||!timingSafeEqual(Buffer.from(mac(envelope.payload),'hex'),Buffer.from(envelope.mac,'hex')))return null;
   result=JSON.parse(envelope.payload);
   if(result.executable!==executable||JSON.stringify(await fingerprint(result.files.map(x=>x[0])))!==JSON.stringify(result.files))return null;
   return digest(Buffer.from(envelope.payload));
  }
  const payload=JSON.stringify(result),tmp=path+'.'+randomBytes(12).toString('hex')+'.tmp';
  try{
   const fd=await open(tmp,'wx',0o600);
   try{if(process.platform==='win32')await assertPrivateFile(tmp,{fresh:true});await fd.writeFile(JSON.stringify({payload,mac:mac(payload)}));await fd.sync();}finally{await fd.close();}
   if(process.platform==='win32'){
    await assertPrivateFile(tmp);
    try{await assertPrivateFile(path);}catch(e){if(e.code!=='ENOENT')throw e;}
   }
   await rename(tmp,path);
   if(process.platform==='win32')await assertPrivateFile(path);
  }
  finally{await unlink(tmp).catch(()=>{});}
  return digest(Buffer.from(payload));
 }catch{return null;}
}
