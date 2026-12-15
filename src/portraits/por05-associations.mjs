// Bounded persistent metadata only; no portrait bytes or player records.
import {open,lstat,realpath,rename,unlink} from 'node:fs/promises';
import {constants} from 'node:fs';
import {join,resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {assertPrivateDirectory,assertPrivateFile} from './por05-permissions.mjs';
const repo=fileURLToPath(new URL('../../',import.meta.url));
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const inside=(a,b)=>{const r=relative(a,b);return !r||(!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep));};
const LIMIT=2*1024*1024;
async function read(path,max){
 const s=await lstat(path);
 if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.size>max||await realpath(path)!==path)throw Error('unsafe');
 const fd=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
 try{const t=await fd.stat();if(t.dev!==s.dev||t.ino!==s.ino||t.nlink!==1||t.size!==s.size)throw Error('unsafe');
 const bytes=Buffer.alloc(t.size+1);let n=0;
 while(n<bytes.length){const {bytesRead}=await fd.read(bytes,n,bytes.length-n,n);if(!bytesRead)break;n+=bytesRead;}
 const end=await fd.stat();if(n!==t.size||end.mtimeMs!==t.mtimeMs||end.ctimeMs!==t.ctimeMs||end.nlink!==1||await realpath(path)!==path)throw Error('changed');
 return bytes.subarray(0,n);
 }finally{await fd.close();}
}
export function persistentAssociations({cacheRoot,secret,maxEntries=4096}){
 if(typeof secret!=='string'||!hex(secret)||!Number.isInteger(maxEntries)||maxEntries<1||maxEntries>4096)return null;
 const root=resolve(cacheRoot),path=join(root,'.bb-por05-associations-v1.json');
 const mac=value=>createHmac('sha256',Buffer.from(secret,'hex')).update(value).digest('hex');
 async function check(){
  const repository=await realpath(repo);
  if(!isAbsolute(cacheRoot)||inside(repository,root)||inside(root,repository)||await realpath(root)!==root||(await lstat(root)).isSymbolicLink())throw Error('unsafe');
  if((await read(join(root,'.bb-portrait-cache-v1'),64)).toString()!=='BB-POR04-v1')throw Error('marker');
  if(process.platform==='win32')await assertPrivateDirectory(root);
 }
 async function load(){
  try{await check();if(process.platform==='win32')await assertPrivateFile(path);const envelope=JSON.parse((await read(path,LIMIT)).toString());
   if(typeof envelope.payload!=='string'||!hex(envelope.mac)||!timingSafeEqual(Buffer.from(mac(envelope.payload),'hex'),Buffer.from(envelope.mac,'hex')))return new Map();
   const entries=JSON.parse(envelope.payload);
   if(!Array.isArray(entries)||entries.length>4096)return new Map();
   return new Map(entries.filter(e=>Array.isArray(e)&&e.length===2&&hex(e[0])&&hex(e[1]?.renderId)&&hex(e[1]?.revision)).slice(-maxEntries));
  }catch{return new Map();}
 }
 let pending=Promise.resolve();
 return {
  async get(key){await pending;return (await load()).get(key);},
  put(key,value){
   if(!hex(key)||!hex(value?.renderId)||!hex(value?.revision))return Promise.resolve();
   const run=async()=>{
    let temp;
    try{await check();if(process.platform==='win32'){try{await assertPrivateFile(path);}catch(e){if(e.code!=='ENOENT')throw e;}}const entries=await load();entries.delete(key);entries.set(key,{renderId:value.renderId,revision:value.revision});
     while(entries.size>maxEntries)entries.delete(entries.keys().next().value);
     const payload=JSON.stringify([...entries]),data=JSON.stringify({payload,mac:mac(payload)});
     if(Buffer.byteLength(data)>LIMIT)return;
     temp=join(root,'.bb-por05-associations-'+randomBytes(12).toString('hex')+'.tmp');
     const fd=await open(temp,'wx',0o600);try{if(process.platform==='win32')await assertPrivateFile(temp,{fresh:true});await fd.writeFile(data);await fd.sync();}finally{await fd.close();}
     await check();
     if(process.platform==='win32'){
      await assertPrivateFile(temp);
      try{await assertPrivateFile(path);}catch(e){if(e.code!=='ENOENT')throw e;}
     }
     await rename(temp,path);temp=null;
     if(process.platform==='win32')await assertPrivateFile(path);
    }catch{}finally{if(temp)await unlink(temp).catch(()=>{});}
   };
   pending=pending.then(run,run);return pending;
  }
 };
}
