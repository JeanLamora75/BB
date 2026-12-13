import {lstat,realpath,open} from 'node:fs/promises';
import {constants} from 'node:fs';
import {resolve,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {inspectImageBytes} from './image-files.mjs';
const root=fileURLToPath(new URL('../../../assets/portraits/',import.meta.url));
const reject=()=>{throw Object.assign(Error('Portrait indisponible ou non autorisé'),{status:404});};
export async function readPlayerPortrait(path){
 if(typeof path!=='string'||!/^assets\/portraits\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(png|webp)$/.test(path)||path.length>500)reject();
 const target=resolve(root,path.slice('assets/portraits/'.length)),rel=relative(root,target);
 if(isAbsolute(rel)||rel.startsWith('..'))reject();
 try{
  let dir=resolve(root);const rootReal=await realpath(dir);if(rootReal!==dir)reject();
  for(const segment of rel.split(sep)){dir=resolve(dir,segment);const s=await lstat(dir);if(s.isSymbolicLink())reject();}
  const before=await lstat(target);if(!before.isFile()||before.nlink!==1||before.size>5*1024*1024||await realpath(target)!==target)reject();
  const fd=await open(target,constants.O_RDONLY|(constants.O_NOFOLLOW??0));
  try{const s=await fd.stat();if(s.ino!==before.ino||s.dev!==before.dev||s.size!==before.size)reject();const b=Buffer.alloc(s.size+1);const {bytesRead}=await fd.read(b,0,b.length,0);if(bytesRead!==s.size)reject();const bytes=b.subarray(0,bytesRead);const m=inspectImageBytes(bytes,target);const decoded=await sharp(bytes,{limitInputPixels:4194304,failOn:'warning'}).raw().toBuffer();if(!decoded.length)reject();return {bytes,mime:m.mime};}finally{await fd.close();}
 }catch{reject();}
}
