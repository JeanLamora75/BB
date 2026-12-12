import { readFile,writeFile,rename,unlink } from 'node:fs/promises';
import { pilot } from '../../../../lab/world/assets/geometry/pilot.mjs';
import { generateRegion,hasProtectedCorrections } from './generate-r01.mjs';
import { generateR12Maritime } from './generate-r12-maritime.mjs';
import { r12Anchor,r12Prior } from './r12-context.mjs';
const mode=process.argv[2];
if(!['--check','--write'].includes(mode)||process.argv.length!==3)throw Error('Usage : node scripts/world/runtime/roads/cli-r12.mjs --check|--write');
if(JSON.stringify(generateRegion(pilot,'R08'))!==JSON.stringify(r12Anchor))throw Error('Réseau d’ancrage divergent : réconciliation explicite nécessaire');
const r12=generateRegion(pilot,'R12'),m=generateR12Maritime(pilot,r12Anchor,r12,r12Prior);
const jobs=[['R12','roadsR12',r12],['R12-maritime','roadsR12Maritime',m]].map(([name,symbol,value])=>{
 const file=new URL('../../../../lab/world/assets/roads/'+name+'.mjs',import.meta.url);
 const prefix='// Référentiel généré explicitement ; ne pas régénérer au chargement.\nexport const '+symbol+' = ';
 return {file,prefix,output:prefix+JSON.stringify(value,null,2)+';\n',temp:new URL(name+'.mjs.tmp',file)};
});
const changed=[];
for(const job of jobs){
 let current;try{current=await readFile(job.file,'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}
 if(current===job.output)continue;
 if(mode==='--check')throw Error('Référentiel divergent : '+job.file.pathname);
 if(current!==undefined){
  if(!current.startsWith(job.prefix)||!current.endsWith(';\n'))throw Error('Format non reconnu');
  if(hasProtectedCorrections(JSON.parse(current.slice(job.prefix.length,-2))))throw Error('Corrections protégées : écriture refusée');
 }
 changed.push(job);
}
const staged=[];
try{
 for(const job of changed){await writeFile(job.temp,job.output,{flag:'wx'});staged.push(job);}
 for(const job of staged)await rename(job.temp,job.file);
}finally{for(const job of staged)try{await unlink(job.temp);}catch(e){if(e.code!=='ENOENT')throw e;}}
console.log(mode==='--check'?'R12 et raccordement maritime reproductibles.':'Référentiels candidats enregistrés ; vérifier et versionner ensemble.');
