import sharp from 'sharp';
import {mkdir,writeFile} from 'node:fs/promises';
import {profiles,profileKey,hash} from '../../src/portraits/por05-contract.mjs';

const dir=new URL('../../src/portraits/n01/',import.meta.url);
await mkdir(dir,{recursive:true});
const size=512,rgba=Buffer.alloc(size*size*4);
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const head=(x-256)**2+(y-164)**2<=83**2;
 const body=((x-256)/175)**2+((y-450)/175)**2<=1;
 if(head||body){const i=(y*size+x)*4;rgba[i]=rgba[i+1]=rgba[i+2]=128;rgba[i+3]=255;}
}
const entries=[];
for(const p of profiles()){
 const file='N01-'+p.size+'-'+(p.lossless?'lossless':'Q'+p.quality)+'.'+p.format;
 const image=sharp(rgba,{raw:{width:size,height:size,channels:4}}).resize(p.size,p.size);
 const bytes=await (p.format==='png'?image.png():image.webp({lossless:p.lossless,quality:p.quality??100})).toBuffer();
 const m=await sharp(bytes).metadata();
 if(m.format!==p.format||m.width!==p.size||m.height!==p.size||!m.hasAlpha)throw Error('Invalid N01 variant');
 const decoded=await sharp(bytes).ensureAlpha().raw().toBuffer();
 if(decoded[3]!==0||decoded[(Math.floor(p.size*.32)*p.size+Math.floor(p.size/2))*4+3]!==255)throw Error('Invalid silhouette');
 await writeFile(new URL(file,dir),bytes);
 entries.push({key:profileKey(p),file,sha256:hash(bytes),bytes:bytes.length});
 console.log(file,bytes.length,hash(bytes));
}
if(entries.length!==16)throw Error('Incomplete N01');
await writeFile(new URL('manifest.json',dir),JSON.stringify({version:1,visual:'N01',entries},null,2)+'\n');
