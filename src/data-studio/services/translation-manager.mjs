import {readFile,lstat,open,rename,unlink,mkdir,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,dirname,resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {loadLocalization,parseDictionary,flattenDictionary,validateCatalogs,translate} from './localization.mjs';
const root=new URL('../../../locales/',import.meta.url);
const bad=m=>Object.assign(Error(m),{status:400}),conflict=m=>Object.assign(Error(m),{status:409});
const safe=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s)&&!['constructor','prototype','__proto__','zero','one','two','few','many','other'].includes(s);
const own=(o,k)=>Object.hasOwn(o,k);
let queue=Promise.resolve();
function split(b,i){
 if(!i||typeof i.key!=='string'||i.key.length>500||!b.config.languages.some(l=>l.code===i.language))throw bad('Langue ou clé invalide');
 const [domain,...parts]=i.key.split('.');
 if(!b.config.domains.includes(domain)||!parts.length||parts.length>11||!parts.every(safe))throw bad('Clé invalide');return {domain,parts};
}
const sorted=m=>[...m].sort(([a],[b])=>a.localeCompare(b));
function revision(b){return createHash('sha256').update(JSON.stringify(b.config.languages.map(l=>[l.code,sorted(b.catalogs.get(l.code))]))).digest('hex');}
function report(b){
 const keys=[...new Set([...b.catalogs.values()].flatMap(m=>[...m.keys()]))].sort();
 return {config:b.config,revision:revision(b),rows:keys.map(key=>({key,domain:key.split('.')[0],values:Object.fromEntries(b.config.languages.map(l=>[l.code,b.catalogs.get(l.code).get(key)??null]))})),coverage:b.config.languages.map(l=>({language:l.code,total:keys.length,present:b.catalogs.get(l.code).size,missing:keys.length-b.catalogs.get(l.code).size}))};
}
export async function listTranslations(options={}){return report(await loadLocalization(options));}
function draft(b,i){
 split(b,i);const map=b.catalogs.get(i.language);
 if(i.operation==='delete'){if(!map.has(i.key))throw bad('Traduction absente');map.delete(i.key);}
 else if(i.operation==='set'){const v=flattenDictionary({message:i.value});if(v.size!==1||!v.has('message'))throw bad('Texte ou pluriel attendu');map.set(i.key,v.get('message'));}
 else throw bad('Opération invalide');
 validateCatalogs(b.catalogs,b.config);
}
function setTree(tree,parts,i){
 let node=tree;const parents=[];
 for(const p of parts.slice(0,-1)){if(!own(node,p)){if(i.operation==='delete')throw bad('Clé absente');node[p]=Object.create(null);}
 if(typeof node[p]!=='object'||own(node[p],'other'))throw conflict('Collision de clé');parents.push([node,p]);node=node[p];}
 const last=parts.at(-1);
 if(own(node,last)&&typeof node[last]==='object'&&!own(node[last],'other'))throw conflict('Collision avec un sous-domaine');
 if(i.operation==='delete'){if(!own(node,last))throw bad('Clé absente');delete node[last];for(const [parent,p] of parents.reverse()){if(!Object.keys(parent[p]).length)delete parent[p];else break;}}
 else node[last]=i.value;
}
async function checkedFile(localeRoot,lang,domain){
 const base=fileURLToPath(localeRoot),dir=join(base,lang);
 const s=await lstat(base);if(!s.isDirectory()||s.isSymbolicLink()||resolve(await realpath(base))!==resolve(base))throw bad('Répertoire non sûr');
 try{await mkdir(dir);}catch(e){if(e.code!=='EEXIST')throw e;}
 const d=await lstat(dir);if(!d.isDirectory()||d.isSymbolicLink()||resolve(await realpath(dir))!==resolve(dir))throw bad('Répertoire de langue non sûr');
 const file=join(dir,domain+'.json');try{const f=await lstat(file);if(!f.isFile()||f.isSymbolicLink()||f.nlink!==1)throw bad('Fichier non sûr');}catch(e){if(e.code!=='ENOENT')throw e;}return file;
}
async function original(file){try{return await readFile(file,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}}
export function changeTranslation(i,options={}){
 const work=queue.then(async()=>{
  const b=await loadLocalization(options),{domain,parts}=split(b,i);
  if(i.revision!==revision(b))throw conflict('Traductions modifiées : actualiser');
  draft(b,i);
  const file=await checkedFile(options.localeRoot??root,i.language,domain),before=await original(file);
  const tree=before===null?Object.create(null):parseDictionary(before);setTree(tree,parts,i);
  const text=JSON.stringify(tree,null,2)+'\n';
  const expected=sorted([...b.catalogs.get(i.language)].filter(([k])=>k.startsWith(domain+'.')).map(([k,v])=>[k.slice(domain.length+1),v]));
  if(JSON.stringify(sorted(flattenDictionary(parseDictionary(text))))!==JSON.stringify(expected))throw conflict('Contenu modifié ou collision');
  const temp=join(dirname(file),'.bb-loc-'+randomUUID()+'.tmp');let handle;
  try{handle=await open(temp,'wx',0o600);await handle.writeFile(text,'utf8');await handle.sync();await handle.close();handle=null;if(await original(file)!==before)throw conflict('Fichier modifié');await rename(temp,file);}
  finally{if(handle)await handle.close();try{await unlink(temp);}catch(e){if(e.code!=='ENOENT')throw e;}}
  return report(await loadLocalization(options));
 });queue=work.catch(()=>{});return work;
}
export async function previewTranslation(i,options={}){
 const b=await loadLocalization(options);split(b,i);if(i.value!==undefined)draft(b,{...i,operation:'set'});return translate(b,i.language,i.key,i.params??{});
}
