import sharp from 'sharp';
import {open,lstat,realpath,readFile} from 'node:fs/promises';
import {constants} from 'node:fs';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {hash,profiles,profileKey,failure} from './por05-contract.mjs';
const limit=20*1024*1024,pixels=16777216;
function encode(image,p){return p.format==='png'?image.png():image.webp({lossless:p.lossless,quality:p.quality??100});}
export async function customVariant(bytes,p){
 if(!Buffer.isBuffer(bytes)||bytes.length>limit)throw failure('CUSTOM_INVALID');
 try{
  const image=sharp(bytes,{limitInputPixels:pixels,failOn:'warning',animated:false});
  const m=await image.metadata();
  if(!['png','jpeg','webp'].includes(m.format)||(m.pages??1)!==1||!m.width||!m.height||m.width>4096||m.height>4096||m.width*m.height>pixels)throw Error();
  const result=await encode(image.autoOrient().ensureAlpha().resize(p.size,p.size,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}),p).toBuffer();
  return {bytes:result,renderId:hash(Buffer.from(JSON.stringify(['custom-v1',hash(bytes),profileKey(p),hash(result)])))};
 }catch{throw failure('CUSTOM_INVALID');}
}
export async function readCustom(root,stored){
 if(typeof stored!=='string'||stored.length>500||!/^assets\/portraits\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:png|jpe?g|webp)$/i.test(stored)||/(^|\/)cache(\/|$)/i.test(stored))throw failure('CUSTOM_INVALID');
 root=resolve(root);const target=resolve(root,stored.slice('assets/portraits/'.length)),rel=relative(root,target);
 if(isAbsolute(rel)||rel.startsWith('..'))throw failure('CUSTOM_INVALID');
 try{
  if(await realpath(root)!==root)throw failure('CUSTOM_INVALID');
  let current=root;for(const part of rel.split(sep)){current=resolve(current,part);if((await lstat(current)).isSymbolicLink()||await realpath(current)!==current)throw failure('CUSTOM_INVALID');}
  const before=await lstat(target);
  if(!before.isFile()||before.nlink!==1||before.size>limit)throw failure('CUSTOM_INVALID');
  const fd=await open(target,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
  try{
   const s=await fd.stat();if(!s.isFile()||s.nlink!==1||s.ino!==before.ino||s.dev!==before.dev||s.size!==before.size)throw failure('CUSTOM_INVALID');
   const b=Buffer.alloc(s.size+1);let offset=0;
   while(offset<b.length){const {bytesRead}=await fd.read(b,offset,b.length-offset,offset);if(!bytesRead)break;offset+=bytesRead;}
   const after=await fd.stat(),named=await lstat(target);
   if(offset!==s.size||after.size!==s.size||after.mtimeMs!==s.mtimeMs||after.ctimeMs!==s.ctimeMs||after.nlink!==1||!named.isFile()||named.nlink!==1||named.ino!==s.ino||named.dev!==s.dev||named.size!==s.size||named.mtimeMs!==s.mtimeMs||named.ctimeMs!==s.ctimeMs||await realpath(target)!==target)throw failure('CUSTOM_INVALID');
   return b.subarray(0,offset);
  }finally{await fd.close();}
 }catch(e){if(e.code==='CUSTOM_INVALID')throw e;throw failure(e.code==='ENOENT'?'CUSTOM_MISSING':'CUSTOM_UNAVAILABLE');}
}
export async function prepareNeutral(dir=new URL('./n01/',import.meta.url)){
 const variants=new Map();
 try{
  const manifest=JSON.parse(await readFile(new URL('manifest.json',dir),'utf8'));
  if(manifest.version!==1||manifest.visual!=='N01'||!Array.isArray(manifest.entries)||manifest.entries.length!==16)throw Error();
  for(const p of profiles()){
   const key=profileKey(p),name='N01-'+p.size+'-'+(p.lossless?'lossless':'Q'+p.quality)+'.'+p.format;
   const matches=manifest.entries.filter(e=>e.key===key);
   if(matches.length!==1)continue;
   const e=matches[0];
   if(e.file!==name||! /^[a-f0-9]{64}$/.test(e.sha256)||!Number.isInteger(e.bytes)||e.bytes<=0||e.bytes>2097152)continue;
   try{
    const url=new URL(name,dir),s=await lstat(url);
    if(!s.isFile()||s.isSymbolicLink()||s.size!==e.bytes)continue;
    const bytes=await readFile(url);
    if(bytes.length!==e.bytes||hash(bytes)!==e.sha256)continue;
    const image=sharp(bytes,{limitInputPixels:262144,failOn:'warning'}),m=await image.metadata();
    if(m.width!==p.size||m.height!==p.size||m.format!==p.format||!m.hasAlpha)continue;
    await image.raw().toBuffer();
    variants.set(key,{bytes,digest:e.sha256});
   }catch{}
  }
 }catch{}
 return p=>{const v=variants.get(profileKey(p));if(!v||hash(v.bytes)!==v.digest)throw failure('FALLBACK_UNAVAILABLE',503);return Buffer.from(v.bytes);};
}
