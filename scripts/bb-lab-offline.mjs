import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
async function list(dir){const entries=await readdir(dir,{withFileTypes:true});const paths=[];for(const e of entries){const path=join(dir,e.name);const normalized=path.replaceAll('\\','/');if(normalized==='lab/world'||normalized==='dist/world')continue;if(e.isDirectory())paths.push(...await list(path));else if(/\.(js|mjs|css|html)$/.test(e.name)&&e.name!=='offline-assets.js'&&e.name!=='sw.js')paths.push(normalized);}return paths;}
const paths=[...await list('dist'),...await list('lab')].sort();
const hash=createHash('sha256');for(const p of paths)hash.update(p).update(await readFile(p));
hash.update(await readFile('lab/sw.js'));
const version=hash.digest('hex');
await writeFile('lab/offline-assets.js','self.BB_OFFLINE='+JSON.stringify({version,paths:['/',...paths.map(p=>'/'+p)]})+';\n');
console.log('Cache hors ligne : '+paths.length+' ressources, '+version);
