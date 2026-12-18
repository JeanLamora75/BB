// Local Studio only. A verified master is an authenticated, regenerable record.
// The key binds the database identity and the complete unmodified appearance.
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {open,lstat,realpath,mkdir,rename,unlink,mkdtemp,rm} from 'node:fs/promises';
import {constants} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
import {hash,profileKey,failure} from './por05-contract.mjs';

const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>hash(Buffer.from(JSON.stringify(canonical(v))));
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const magic=Buffer.from('BBSPNG01'), header=136, max=2*1024*1024;
export function studioPortraitKey(p){
 const c=p?.portrait_config;
 if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(p?.id??'')||p.portrait_path!=null||!c||c.generation?.mode!=='production'||c.identity?.speciesId!==p.race_id||c.identity?.gender!==p.gender||!['human','orc','elf','dwarf'].includes(p.race_id)||p.gender!=='male')throw failure('INVALID_CONFIG');
 return digest(['studio-master-v1',p.id,p.race_id,p.gender,c]);
}
export async function createStudioPortraitStore({cacheRoot,secret,compose,protectDirectory=async()=>{}}){
 if(!hex(secret)||typeof compose!=='function')throw failure('CACHE_UNAVAILABLE');
 const dir=join(cacheRoot,'studio-png-v1');
 let fresh=false;
 try{await mkdir(dir,{mode:0o700});fresh=true;}catch(e){if(e.code!=='EEXIST')throw e;}
 await protectDirectory(dir,{fresh});
 if(await realpath(dir)!==dir||!(await lstat(dir)).isDirectory())throw failure('CACHE_UNAVAILABLE');
 const mac=(key,pngHash,pixelHash)=>createHmac('sha256',Buffer.from(secret,'hex')).update('BBSPNG01:'+key+':'+pngHash+':'+pixelHash).digest();
 // Bounded in-memory variants. Masters remain on the private disk cache.
 const variants=new Map(),pending=new Map();let tail=Promise.resolve(),closed=false;
 async function read(p){
  const key=studioPortraitKey(p),path=join(dir,key+'.bbpng');
  try{
   const st=await lstat(path);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<=header||st.size>max+header||await realpath(path)!==path)return null;
   const fd=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0));
   let raw;
   try{const before=await fd.stat();if(before.dev!==st.dev||before.ino!==st.ino||before.size!==st.size||before.nlink!==1)return null;
    raw=Buffer.alloc(before.size+1);let n=0;
    while(n<raw.length){const {bytesRead}=await fd.read(raw,n,raw.length-n,n);if(!bytesRead)break;n+=bytesRead;}
    const after=await fd.stat();if(n!==before.size||after.size!==before.size||after.mtimeMs!==before.mtimeMs||after.ctimeMs!==before.ctimeMs||after.nlink!==1||await realpath(path)!==path)return null;
    raw=raw.subarray(0,n);
   }finally{await fd.close();}
   if(raw.length<=header||raw.length>max+header||!raw.subarray(0,8).equals(magic)||raw.subarray(8,40).toString('hex')!==key)return null;
   const pngHash=raw.subarray(40,72).toString('hex'),pixelHash=raw.subarray(72,104).toString('hex'),bytes=raw.subarray(header);
   if(!timingSafeEqual(mac(key,pngHash,pixelHash),raw.subarray(104,136))||hash(bytes)!==pngHash)return null;
   return {key,bytes,pngHash,pixelHash};
  }catch{return null;}
 }
 async function put(p,result,proof){
  const key=studioPortraitKey(p),v=result?.verification,c=p.portrait_config;
  if(closed||result?.ok!==true||!v||!hex(v.pngSha256)||!hex(v.pixelSha256)||v.width!==512||v.height!==512||v.mode!=='RGBA'||!['PASS','OPAQUE_BACKGROUND_ACCEPTED'].includes(v.alphaStatus)||!Object.entries(c.provenance??{}).every(([k,x])=>v.provenance?.[k]===x)||!(Buffer.isBuffer(result.pngBytes)||(typeof result.png==='string'&&result.png.length<=Math.ceil(max/3)*4)))throw failure('INVALID_MASTER');
  if(proof&&(proof.configSha256!==digest(c)||proof.pngSha256!==v.pngSha256||proof.pixelSha256!==v.pixelSha256))throw failure('INVALID_MASTER');
  const bytes=Buffer.isBuffer(result.pngBytes)?result.pngBytes:Buffer.from(result.png,'base64');
  if(bytes.length>max||hash(bytes)!==v.pngSha256)throw failure('INVALID_MASTER');
  const image=sharp(bytes,{limitInputPixels:262144,failOn:'warning',animated:false}),m=await image.metadata();
  if(m.format!=='png'||m.width!==512||m.height!==512||!m.hasAlpha||(m.pages??1)!==1)throw failure('INVALID_MASTER');
  const {data,info}=await image.raw().toBuffer({resolveWithObject:true});
  if(info.channels!==4||hash(data)!==v.pixelSha256||!data.some((x,i)=>i%4===3&&x!==0))throw failure('INVALID_MASTER');
  const path=join(dir,key+'.bbpng'),tmp=join(dir,'.tmp-'+randomBytes(16).toString('hex'));
  // An envelope prevents partial updates or a mistaken association with another player.
  const raw=Buffer.concat([magic,Buffer.from(key,'hex'),Buffer.from(v.pngSha256,'hex'),Buffer.from(v.pixelSha256,'hex'),mac(key,v.pngSha256,v.pixelSha256),bytes]);
  try{
   const fd=await open(tmp,'wx',0o600);try{await fd.writeFile(raw);}finally{await fd.close();}
   if(closed)throw failure('CACHE_UNAVAILABLE');
   await rename(tmp,path);
  }finally{await unlink(tmp).catch(()=>{});}
  return {key,bytes,pngHash:v.pngSha256,pixelHash:v.pixelSha256};
 }
 async function readVerified(p,proof){
  const existing=await read(p);
  return existing&&proof?.configSha256===digest(p.portrait_config)&&existing.pngHash===proof.pngSha256&&existing.pixelHash===proof.pixelSha256?existing:null;
 }
 async function verify(p,proof){return Boolean(await readVerified(p,proof));
 }
 async function restore(p){
  const key=studioPortraitKey(p),existing=await read(p);if(existing)return existing;
  if(pending.has(key))return pending.get(key);
  if(closed||pending.size>=128)throw failure('SERVICE_BUSY');
  const job=tail.then(async()=>{
   if(closed)throw failure('SERVICE_BUSY');
   const found=await read(p);if(found)return found;
   const result=await compose(p);
   return put(p,result);
  });
  pending.set(key,job);tail=job.catch(()=>{});
  try{return await job;}finally{pending.delete(key);}
 }
 async function variant(master,p){
  const k=master.key+':'+master.pngHash+':'+profileKey(p),cached=variants.get(k);
  if(cached){variants.delete(k);variants.set(k,cached);return {...cached,bytes:Buffer.from(cached.bytes)};}
  let bytes=master.bytes;
  if(p.size!==512||p.format!=='png'){
   const image=sharp(bytes,{limitInputPixels:262144,failOn:'warning'}).resize(p.size,p.size,{kernel:'lanczos3'});
   bytes=await (p.format==='png'?image.png():image.webp({lossless:p.lossless,quality:p.quality??100})).toBuffer();
  }
  const value={bytes,revision:master.key,renderId:digest(['studio-render-v1',master.key,profileKey(p),hash(bytes)]),associated:true};
  variants.set(k,value);while(variants.size>128)variants.delete(variants.keys().next().value);
  return {...value,bytes:Buffer.from(bytes)};
 }
 // A separate private directory per lot. Neither player input nor IPC can
 // select an arbitrary file. All bytes still pass the original put checks.
 async function createStage(){
  if(closed)throw failure('CACHE_UNAVAILABLE');
  const path=await mkdtemp(join(dir,'.stage-'));
  let ended=false;
  // The parent was qualified once at server startup: its Windows DACL
  // grants only the current user, with ContainerInherit/ObjectInherit.
  // mkdtemp is exclusive; POSIX creates mode 0700. No PowerShell per lot.
  try{const st=await lstat(path);if(!st.isDirectory()||st.isSymbolicLink()||await realpath(path)!==path||process.platform!=='win32'&&((st.mode&0o777)!==0o700||st.uid!==process.getuid()))throw failure('CACHE_UNAVAILABLE');}
  catch(e){await rm(path,{recursive:true,force:true});throw e;}
  return {path,async read(name){
   if(ended||typeof name!=='string'||!/^[a-f0-9]{32}\.png$/.test(name))throw failure('INVALID_MASTER');
   const file=join(path,name),st=await lstat(file);
   if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.size<1||st.size>max||await realpath(file)!==file)throw failure('INVALID_MASTER');
   const fd=await open(file,constants.O_RDONLY|(constants.O_NOFOLLOW??0));
   try{
    const before=await fd.stat();
    if(before.dev!==st.dev||before.ino!==st.ino||before.size!==st.size||before.nlink!==1)throw failure('INVALID_MASTER');
    const buf=Buffer.alloc(st.size+1);let n=0;
    while(n<buf.length){const {bytesRead}=await fd.read(buf,n,buf.length-n,n);if(!bytesRead)break;n+=bytesRead;}
    const after=await fd.stat();
    if(n!==st.size||after.size!==st.size||after.mtimeMs!==before.mtimeMs||after.ctimeMs!==before.ctimeMs||after.nlink!==1||await realpath(file)!==file)throw failure('INVALID_MASTER');
    return buf.subarray(0,n);
   }finally{await fd.close();await unlink(file).catch(()=>{});}
  },async close(){if(!ended){ended=true;await rm(path,{recursive:true,force:true});}}};
 }
 return {read,readVerified,put,verify,restore,variant,createStage,close(){closed=true;variants.clear();}};
}
