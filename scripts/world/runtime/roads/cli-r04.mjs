import { readFile,writeFile,rename,unlink } from 'node:fs/promises';
import { pilot } from '../../../../data/world/geography/pilot.mjs';
import { roadsR01 } from '../../../../data/world/networks/legacy/R01.mjs';
import { roadsR02 } from '../../../../data/world/networks/legacy/R02.mjs';
import { roadsR03 } from '../../../../data/world/networks/legacy/R03.mjs';
import { roadsR01R02 } from '../../../../data/world/networks/legacy/R01-R02.mjs';
import { roadsR01R03 } from '../../../../data/world/networks/legacy/R01-R03.mjs';
import { roadsR02R03 } from '../../../../data/world/networks/legacy/R02-R03.mjs';
import { generateRegion,hasProtectedCorrections } from './generate-r01.mjs';
import { generateRegionalLinks } from './generate-r01-r02.mjs';
import { generateR04Maritime } from './generate-r04-maritime.mjs';
const mode=process.argv[2];
if(!['--check','--write'].includes(mode)||process.argv.length!==3)throw Error('Usage : node scripts/world/runtime/roads/cli-r04.mjs --check|--write');
const [a,b,c]=[roadsR01,roadsR02,roadsR03],same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),other=n=>({nodes:n.nodes,segments:n.segments,routes:[]});
for(const n of [a,b,c])if(!same(generateRegion(pilot,n.regionId),n))throw Error('Réseau antérieur divergent : '+n.regionId);
const ab=generateRegionalLinks(pilot,a,b),ac=generateRegionalLinks(pilot,a,c,[other(b),ab]),bc=generateRegionalLinks(pilot,b,c,[other(a),ab,ac]);
if(!same(ab,roadsR01R02)||!same(ac,roadsR01R03)||!same(bc,roadsR02R03))throw Error('Raccordement antérieur divergent');
const prior=[ab,ac,bc],d=generateRegion(pilot,'R04'),ad=generateRegionalLinks(pilot,a,d,[other(b),other(c),...prior]),bd=generateRegionalLinks(pilot,b,d,[other(a),other(c),...prior,ad]),cd=generateRegionalLinks(pilot,c,d,[other(a),other(b),...prior,ad,bd]);
if([ad,bd,cd].some(n=>n.routes.length))throw Error('Nouvelle possibilité terrestre : réconciliation explicite nécessaire avant désenclavement maritime');
const m=generateR04Maritime(pilot,[a,b,c],d,prior);
const jobs=[['R04','roadsR04',d],['R01-R04','roadsR01R04',ad],['R02-R04','roadsR02R04',bd],['R03-R04','roadsR03R04',cd],['R04-maritime','roadsR04Maritime',m]].map(([name,symbol,value])=>{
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
console.log(mode==='--check'?'R04 et raccordements reproductibles.':'Référentiels candidats enregistrés ; vérifier et versionner ensemble.');
