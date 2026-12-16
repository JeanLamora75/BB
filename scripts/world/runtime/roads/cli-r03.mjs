import { readFile,writeFile,rename,unlink } from 'node:fs/promises';
import { pilot } from '../../../../data/world/geography/pilot.mjs';
import { roadsR01 } from '../../../../data/world/networks/legacy/R01.mjs';
import { roadsR02 } from '../../../../data/world/networks/legacy/R02.mjs';
import { roadsR01R02 } from '../../../../data/world/networks/legacy/R01-R02.mjs';
import { generateR01,generateR02,generateR03,hasProtectedCorrections } from './generate-r01.mjs';
import { generateR01R02,generateRegionalLinks } from './generate-r01-r02.mjs';

const mode=process.argv[2];
if(!['--check','--write'].includes(mode)||process.argv.length!==3)throw Error('Usage : node scripts/world/runtime/roads/cli-r03.mjs --check|--write');
if(JSON.stringify(generateR01(pilot))!==JSON.stringify(roadsR01))throw Error('R01 diverge : réconciliation explicite nécessaire');
if(JSON.stringify(generateR02(pilot))!==JSON.stringify(roadsR02)||JSON.stringify(generateR01R02(pilot,roadsR01,roadsR02))!==JSON.stringify(roadsR01R02))throw Error('R02 ou raccordements existants divergents : réconciliation explicite nécessaire');
const r03=generateR03(pilot);
const other=n=>({nodes:n.nodes,segments:n.segments,routes:[]});
const l13=generateRegionalLinks(pilot,roadsR01,r03,[other(roadsR02),roadsR01R02]);
const l23=generateRegionalLinks(pilot,roadsR02,r03,[other(roadsR01),roadsR01R02,l13]);
if(!l13.routes.length&&!l23.routes.length)throw Error('R03 isolée : écriture refusée');
const jobs=[['R03','roadsR03',r03],['R01-R03','roadsR01R03',l13],['R02-R03','roadsR02R03',l23]].map(([name,symbol,value])=>{
 const file=new URL('../../../../data/world/networks/legacy/'+name+'.mjs',import.meta.url);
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
console.log(mode==='--check'?'R03 et raccordements reproductibles.':'Référentiels candidats enregistrés ; vérifier et versionner ensemble.');
