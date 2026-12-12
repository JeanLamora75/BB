import sharp from 'sharp';
import {lstat,readdir,realpath,open} from 'node:fs/promises';
import {constants} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const assets=fileURLToPath(new URL('../../../assets/',import.meta.url));
const max=5*1024*1024;
const invalid=message=>Object.assign(Error(message),{status:400});
export function validImageName(name){return typeof name==='string'&&name.length<=200&&/^[a-z0-9_-]+\.(png|webp)$/.test(name)&&!/^(con|prn|aux|nul|com[0-9]|lpt[0-9])\./.test(name);}
async function directory(path){const parent=dirname(path);if(parent!==path)await directory(parent);const s=await lstat(path);if(!s.isDirectory()||s.isSymbolicLink())throw invalid('Répertoire graphique non autorisé');}
async function root(family,assetRoot=assets){if(!['items','sponsors','territories','destinations','places'].includes(family))throw invalid('Famille graphique inconnue');const path=resolve(assetRoot,family);try{await directory(path);return await realpath(path);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
export function inspectImageBytes(bytes,name){
 const reject=()=>{throw invalid('Image invalide, animée ou hors limites');};
 if(bytes.length>max||bytes.length<24)reject();
 let width,height,mime;
 if(name.endsWith('.png')){
  if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))reject();
  let at=8,first=true,idat=false,end=false;
  while(at+12<=bytes.length){const n=bytes.readUInt32BE(at),type=bytes.toString('ascii',at+4,at+8),p=at+8;if(n>bytes.length-p-4)reject();
   if(first){if(type!=='IHDR'||n!==13)reject();width=bytes.readUInt32BE(p);height=bytes.readUInt32BE(p+4);first=false;}
   else if(type==='IHDR'||['acTL','fcTL','fdAT'].includes(type))reject();
   if(type==='IDAT'&&n>0)idat=true;
   at=p+n+4;if(type==='IEND'){if(n!==0||at!==bytes.length)reject();end=true;break;}
  }
  if(!idat||!end)reject();mime='image/png';
 }else if(name.endsWith('.webp')){
  if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP'||bytes.readUInt32LE(4)!==bytes.length-8)reject();
  let at=12,frame=false,canvas;
  while(at+8<=bytes.length){const type=bytes.toString('ascii',at,at+4),n=bytes.readUInt32LE(at+4),p=at+8;if(n>bytes.length-p||p+n+(n%2)>bytes.length)reject();
   if(['ANIM','ANMF'].includes(type))reject();
   if(type==='VP8X'){if(n!==10||canvas||bytes[p]&2)reject();canvas=[1+bytes.readUIntLE(p+4,3),1+bytes.readUIntLE(p+7,3)];}
   if(type==='VP8 '||type==='VP8L'){if(frame)reject();frame=true;
    if(type==='VP8 '){if(n<10||bytes[p]&1||bytes.readUIntLE(p+3,3)!==0x2a019d)reject();width=bytes.readUInt16LE(p+6)&0x3fff;height=bytes.readUInt16LE(p+8)&0x3fff;}
    else{if(n<5||bytes[p]!==0x2f)reject();const bits=bytes.readUInt32LE(p+1);width=(bits&0x3fff)+1;height=((bits>>>14)&0x3fff)+1;}}
   at=p+n+(n%2);
  }
  if(!frame||at!==bytes.length||canvas&&(canvas[0]!==width||canvas[1]!==height))reject();mime='image/webp';
 }else reject();
 if(!width||!height||width>2048||height>2048||width*height>4194304)reject();return {mime,width,height};
}
async function verifyDecodedImage(bytes,metadata){
 try{
  const decoder=sharp(bytes,{limitInputPixels:4194304,failOn:'warning',sequentialRead:true,animated:false});
  const m=await decoder.metadata();
  if(m.width!==metadata.width||m.height!==metadata.height||(m.pages??1)!==1||m.format!==(metadata.mime==='image/png'?'png':'webp'))throw Error('Format');
  // Force decode without preserving output, limited to 4,194,304 pixels.
  await decoder.raw().toBuffer();
 }catch{throw invalid('Image invalide ou non décodable');}
}
export async function readImageFile(family,name,{assetRoot=assets}={}){
 if(!validImageName(name))throw invalid('Nom de fichier graphique invalide');const dir=await root(family,assetRoot);
 const missing=()=>Object.assign(Error('Fichier graphique indisponible'),{status:404});if(!dir)throw missing();
 const entries=await readdir(dir,{withFileTypes:true});if(!entries.some(x=>x.name===name&&x.isFile()&&!x.isSymbolicLink()))throw missing();
 const path=join(dir,name),before=await lstat(path);
 if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||await realpath(path)!==path||before.size>max)throw invalid('Fichier graphique non autorisé');
 const handle=await open(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0));
 try{const s=await handle.stat();if(!s.isFile()||s.dev!==before.dev||s.ino!==before.ino||s.size>max||s.nlink!==1)throw invalid('Fichier graphique modifié');const buffer=Buffer.alloc(s.size+1);const {bytesRead}=await handle.read(buffer,0,buffer.length,0);if(bytesRead!==s.size)throw invalid('Fichier graphique modifié');const bytes=buffer.subarray(0,bytesRead);const metadata=inspectImageBytes(bytes,name);await verifyDecodedImage(bytes,metadata);return {...metadata,bytes,fingerprint:createHash('sha256').update(bytes).digest('hex')};}finally{await handle.close();}
}
export async function listImageFiles(family,options={}){const dir=await root(family,options.assetRoot??assets);if(!dir)return [];const entries=await readdir(dir,{withFileTypes:true});if(entries.length>10000)throw invalid('Trop de fichiers graphiques');const names=entries.filter(x=>x.isFile()&&!x.isSymbolicLink()&&validImageName(x.name)).map(x=>x.name).sort();const valid=[];for(const name of names){try{await readImageFile(family,name,options);valid.push(name);}catch(e){if(![400,404].includes(e.status)&&e.code!=='ENOENT')throw e;}}return valid;}
