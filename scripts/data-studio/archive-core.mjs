import { createHash } from 'node:crypto';
import { lstat, mkdir, open, rename, rm, mkdtemp, readdir } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { inflateRawSync, crc32 } from 'node:zlib';

async function info(p) { try { return await lstat(p); } catch(e) { if(e.code==='ENOENT') return null; throw e; } }
export async function safeDir(p) {
  const parent=dirname(p); if(parent!==p) await safeDir(parent);
  let s=await info(p); if(!s){ try{await mkdir(p,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;} s=await lstat(p); }
  if(!s.isDirectory()||s.isSymbolicLink())throw Error('unsafe directory');
}
async function readVerified(p,spec){
  const s=await info(p); if(!s||!s.isFile()||s.isSymbolicLink()||s.size>spec.maxBytes)throw Error('invalid archive');
  const f=await open(p,'r'); try{const b=await f.readFile();if(b.length>spec.maxBytes||createHash('sha256').update(b).digest('hex')!==spec.sha256)throw Error('invalid archive');return b;}finally{await f.close();}
}
export async function acquire(root,spec,{consent=false,fetcher=fetch}={}){
  const dir=join(resolve(root),'archives'), dest=join(dir,spec.archiveName);
  await safeDir(dir);
  if(await info(dest)){await readVerified(dest,spec);return dest;}
  if(consent!==true)throw Error('consent required');
  const tmp=await mkdtemp(join(dir,'download-'));const file=join(tmp,'archive');
  try{
    const response=await fetcher(spec.url,{redirect:'error',signal:AbortSignal.timeout(180000)});
    if(!response.ok||!response.body)throw Error('download failed');
    const f=await open(file,'wx',0o600);let size=0;
    try{for await(const chunk of response.body){size+=chunk.length;if(size>spec.maxBytes)throw Error('archive too large');await f.writeFile(chunk);}}finally{await f.close();}
    await readVerified(file,spec);if(await info(dest))throw Error('archive already exists');await rename(file,dest);return dest;
  }finally{await rm(tmp,{recursive:true,force:true});}
}
function entries(b){
  const end=b.length-22;if(end<0||b.readUInt32LE(end)!==0x06054b50||b.readUInt16LE(end+4)||b.readUInt16LE(end+6)||b.readUInt16LE(end+20))throw Error('unsupported zip');
  const count=b.readUInt16LE(end+10), start=b.readUInt32LE(end+16);if(count!==b.readUInt16LE(end+8)||count>30000||start+b.readUInt32LE(end+12)!==end)throw Error('invalid directory');
  let p=start,total=0;const out=[],seen=new Set();
  for(let i=0;i<count;i++){
    if(p+46>end||b.readUInt32LE(p)!==0x02014b50)throw Error('invalid entry');
    const flags=b.readUInt16LE(p+8),method=b.readUInt16LE(p+10),crc=b.readUInt32LE(p+16),packed=b.readUInt32LE(p+20),size=b.readUInt32LE(p+24),n=b.readUInt16LE(p+28),extra=b.readUInt16LE(p+30),comment=b.readUInt16LE(p+32),attr=b.readUInt32LE(p+38),offset=b.readUInt32LE(p+42);
    if(p+46+n+extra+comment>end||flags&~0x800||![0,8].includes(method)||b.readUInt16LE(p+34))throw Error('unsupported entry');
    const name=b.subarray(p+46,p+46+n).toString('utf8');p+=46+n+extra+comment;
    const directory=name.endsWith('/'),parts=name.replace(/\/$/,'').split('/');
    if(parts[0]!=='pgsql'||(!directory&&parts.length<2)||parts.some(x=>! /^[A-Za-z0-9_ .+()-]+$/.test(x)||x==='.'||x==='..'||/[. ]$/.test(x)||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(x)))throw Error('unsafe entry name');
    const type=(attr>>>16)&0xf000;if(type&&type!==(directory?0x4000:0x8000)||attr&0x400)throw Error('unsafe entry type');
    const key=parts.join('/').toLowerCase();if(seen.has(key))throw Error('duplicate entry');seen.add(key);
    if(offset+30>start||b.readUInt32LE(offset)!==0x04034b50)throw Error('invalid local header');
    const ln=b.readUInt16LE(offset+26),le=b.readUInt16LE(offset+28),from=offset+30+ln+le;
    if(from+packed>start||b.subarray(offset+30,offset+30+ln).toString('utf8')!==name||b.readUInt16LE(offset+6)!==flags||b.readUInt16LE(offset+8)!==method||b.readUInt32LE(offset+14)!==crc||b.readUInt32LE(offset+18)!==packed||b.readUInt32LE(offset+22)!==size)throw Error('inconsistent local header');
    total+=size;if(total>2*1024**3||size>256*1024**2||(directory&&(size||packed)))throw Error('expanded size limit');
    out.push({parts,directory,method,crc,size,from,packed});
  }
  if(p!==end)throw Error('invalid directory length');return out;
}
const requiredExecutables=['postgres.exe','initdb.exe','pg_ctl.exe','pg_isready.exe','pg_controldata.exe','psql.exe'];
function selected(e){
  const [,area,name]=e.parts;
  if(e.parts.length===1)return e.directory;
  if(e.parts.length===2&&!e.directory)return /(?:license|licence|copyright|notice|copying)/i.test(area);
  if(area==='lib'||area==='share')return true;
  if(area!=='bin')return false;
  if(e.parts.length===2)return e.directory;
  return e.parts.length===3&&!e.directory&&(requiredExecutables.includes(name)||/\.dll$/i.test(name)||/(?:license|licence|copyright|notice|copying)/i.test(name));
}
export async function extract(root,spec){
  root=resolve(root);const staging=join(root,'staging'),target=root;await safeDir(join(root,'archives'));await safeDir(staging);
  if(await info(join(target,'bin')))throw Error('runtime already exists');
  const b=await readVerified(join(root,'archives',spec.archiveName),spec), list=entries(b);
  const temp=await mkdtemp(join(staging,'extract-'));
  try{
    for(const e of list){if(!selected(e))continue;const dest=join(temp,...e.parts);if(e.directory){await safeDir(dest);continue;}await safeDir(dirname(dest));const packed=b.subarray(e.from,e.from+e.packed);const data=e.method===0?packed:inflateRawSync(packed,{maxOutputLength:Math.max(1,e.size)});if(data.length!==e.size||crc32(data)!==e.crc)throw Error('invalid entry checksum');const f=await open(dest,'wx',0o600);try{await f.writeFile(data);}finally{await f.close();}}
    for(const name of requiredExecutables){const s=await info(join(temp,'pgsql','bin',name));if(!s?.isFile()||!s.size)throw Error('missing executable');}
    const source=join(temp,'pgsql'), names=await readdir(source), moved=[];
    for(const name of names)if(await info(join(target,name)))throw Error('runtime already exists');
    try{for(const name of names){await rename(join(source,name),join(target,name));moved.push(name);}}catch(e){for(const name of moved.reverse())await rename(join(target,name),join(source,name));throw e;}
    return target;
  }finally{await rm(temp,{recursive:true,force:true});}
}
