// Read-only POR04 L3 envelope reader. No new cache or writes.
import {open,lstat,realpath} from 'node:fs/promises';
import {constants} from 'node:fs';
import {resolve,relative,isAbsolute,sep,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {hash} from './por05-contract.mjs';
const repository=fileURLToPath(new URL('../../',import.meta.url));
const MAX=8*1024*1024, MAGIC=Buffer.from('BBPOR04\0');
const inside=(a,b)=>{const r=relative(a,b);return r===''||(!isAbsolute(r)&&r!=='..'&&!r.startsWith('..'+sep));};
async function safeFile(path,max){
 const before=await lstat(path);
 if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||before.size>max||await realpath(path)!==path)return null;
 const fd=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
 try{
  const s=await fd.stat();
  if(!s.isFile()||s.nlink!==1||s.dev!==before.dev||s.ino!==before.ino||s.size!==before.size)return null;
  const bytes=Buffer.alloc(s.size+1);let offset=0;
  while(offset<bytes.length){const {bytesRead}=await fd.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)break;offset+=bytesRead;}
  const after=await fd.stat();
  if(offset!==s.size||after.size!==s.size||after.mtimeMs!==s.mtimeMs||after.ctimeMs!==s.ctimeMs||after.nlink!==1||await realpath(path)!==path)return null;
  return bytes.subarray(0,offset);
 }finally{await fd.close();}
}
export async function readL3(cacheRoot,key,p){
 if(typeof cacheRoot!=='string'||!isAbsolute(cacheRoot)||! /^[a-f0-9]{64}$/.test(key)||![64,128,256,512].includes(p.size)||!['png','webp'].includes(p.format))return null;
 try{
  const root=resolve(cacheRoot),repo=await realpath(repository);
  if(inside(repo,root)||inside(root,repo)||await realpath(root)!==root||(await lstat(root)).isSymbolicLink())return null;
  const marker=await safeFile(join(root,'.bb-portrait-cache-v1'),64);
  if(marker?.toString('ascii')!=='BB-POR04-v1')return null;
  let dir=root;
  for(const part of ['L3',key.slice(0,2),key.slice(2,4)]){
   dir=join(dir,part);const st=await lstat(dir);
   if(!st.isDirectory()||st.isSymbolicLink()||await realpath(dir)!==dir)return null;
  }
  const raw=await safeFile(join(dir,key+'.bbcache'),MAX);
  if(!raw||raw.length<=72||!raw.subarray(0,8).equals(MAGIC)||raw.subarray(8,40).toString('hex')!==key)return null;
  const bytes=raw.subarray(72);
  if(hash(bytes)!==raw.subarray(40,72).toString('hex'))return null;
  const image=sharp(bytes,{limitInputPixels:262144,failOn:'warning'}),m=await image.metadata();
  if(m.width!==p.size||m.height!==p.size||m.format!==p.format||(m.pages??1)!==1||(p.format==='png'&&!m.hasAlpha)||!['srgb','rgb'].includes(m.space))return null;
  const {data,info}=await image.ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.channels!==4)return null;
  let visible=false;for(let i=3;i<data.length;i+=4)if(data[i]){visible=true;break;}
  return visible?Buffer.from(bytes):null;
 }catch{return null;}
}
