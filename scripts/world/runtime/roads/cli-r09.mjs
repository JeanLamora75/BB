import { readFile,writeFile,rename,unlink } from 'node:fs/promises';
import { pilot } from '../../../../data/world/geography/pilot.mjs';
import { roadsR01 } from '../../../../data/world/networks/legacy/R01.mjs';
import { roadsR02 } from '../../../../data/world/networks/legacy/R02.mjs';
import { roadsR03 } from '../../../../data/world/networks/legacy/R03.mjs';
import { roadsR04 } from '../../../../data/world/networks/legacy/R04.mjs';
import { roadsR01R02 } from '../../../../data/world/networks/legacy/R01-R02.mjs';
import { roadsR01R03 } from '../../../../data/world/networks/legacy/R01-R03.mjs';
import { roadsR02R03 } from '../../../../data/world/networks/legacy/R02-R03.mjs';
import { roadsR01R04 } from '../../../../data/world/networks/legacy/R01-R04.mjs';
import { roadsR02R04 } from '../../../../data/world/networks/legacy/R02-R04.mjs';
import { roadsR03R04 } from '../../../../data/world/networks/legacy/R03-R04.mjs';
import { roadsR04Maritime } from '../../../../data/world/networks/legacy/R04-maritime.mjs';
import { roadsR05 } from '../../../../data/world/networks/legacy/R05.mjs';
import { roadsR01R05 } from '../../../../data/world/networks/legacy/R01-R05.mjs';
import { roadsR02R05 } from '../../../../data/world/networks/legacy/R02-R05.mjs';
import { roadsR03R05 } from '../../../../data/world/networks/legacy/R03-R05.mjs';
import { roadsR04R05 } from '../../../../data/world/networks/legacy/R04-R05.mjs';
import { roadsR06 } from '../../../../data/world/networks/legacy/R06.mjs';
import { roadsR01R06 } from '../../../../data/world/networks/legacy/R01-R06.mjs';
import { roadsR02R06 } from '../../../../data/world/networks/legacy/R02-R06.mjs';
import { roadsR03R06 } from '../../../../data/world/networks/legacy/R03-R06.mjs';
import { roadsR04R06 } from '../../../../data/world/networks/legacy/R04-R06.mjs';
import { roadsR05R06 } from '../../../../data/world/networks/legacy/R05-R06.mjs';
import { roadsR07 } from '../../../../data/world/networks/legacy/R07.mjs';
import { roadsR01R07 } from '../../../../data/world/networks/legacy/R01-R07.mjs';
import { roadsR02R07 } from '../../../../data/world/networks/legacy/R02-R07.mjs';
import { roadsR03R07 } from '../../../../data/world/networks/legacy/R03-R07.mjs';
import { roadsR04R07 } from '../../../../data/world/networks/legacy/R04-R07.mjs';
import { roadsR05R07 } from '../../../../data/world/networks/legacy/R05-R07.mjs';
import { roadsR06R07 } from '../../../../data/world/networks/legacy/R06-R07.mjs';
import { roadsR08 } from '../../../../data/world/networks/legacy/R08.mjs';
import { roadsR01R08 } from '../../../../data/world/networks/legacy/R01-R08.mjs';
import { roadsR02R08 } from '../../../../data/world/networks/legacy/R02-R08.mjs';
import { roadsR03R08 } from '../../../../data/world/networks/legacy/R03-R08.mjs';
import { roadsR04R08 } from '../../../../data/world/networks/legacy/R04-R08.mjs';
import { roadsR05R08 } from '../../../../data/world/networks/legacy/R05-R08.mjs';
import { roadsR06R08 } from '../../../../data/world/networks/legacy/R06-R08.mjs';
import { roadsR07R08 } from '../../../../data/world/networks/legacy/R07-R08.mjs';
import { generateRegion,hasProtectedCorrections } from './generate-r01.mjs';
import { generateRegionalLinks } from './generate-r01-r02.mjs';
import { generateR04Maritime } from './generate-r04-maritime.mjs';
const mode=process.argv[2];
if(!['--check','--write'].includes(mode)||process.argv.length!==3)throw Error('Usage : node scripts/world/runtime/roads/cli-r09.mjs --check|--write');
const old=[roadsR01,roadsR02,roadsR03,roadsR04],same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),other=n=>({nodes:n.nodes,segments:n.segments,routes:[]});
const [a,b,c,d]=old;for(const n of old)if(!same(generateRegion(pilot,n.regionId),n))throw Error('Réseau antérieur divergent : '+n.regionId);
const ab=generateRegionalLinks(pilot,a,b),ac=generateRegionalLinks(pilot,a,c,[other(b),ab]),bc=generateRegionalLinks(pilot,b,c,[other(a),ab,ac]);
const before=[ab,ac,bc],ad=generateRegionalLinks(pilot,a,d,[other(b),other(c),...before]),bd=generateRegionalLinks(pilot,b,d,[other(a),other(c),...before,ad]),cd=generateRegionalLinks(pilot,c,d,[other(a),other(b),...before,ad,bd]),m=generateR04Maritime(pilot,[a,b,c],d,before);
const prior=[ab,ac,bc,ad,bd,cd,m],saved=[roadsR01R02,roadsR01R03,roadsR02R03,roadsR01R04,roadsR02R04,roadsR03R04,roadsR04Maritime];
if(!prior.every((n,i)=>same(n,saved[i])))throw Error('Raccordement antérieur divergent');
const e=generateRegion(pilot,'R05'),previousLinks=[];
if(!same(e,roadsR05))throw Error('Réseau R05 divergent');
for(const n of old)previousLinks.push(generateRegionalLinks(pilot,n,e,[...old.filter(x=>x!==n).map(other),...prior,...previousLinks]));
const saved05=[roadsR01R05,roadsR02R05,roadsR03R05,roadsR04R05];
if(!previousLinks.every((n,i)=>same(n,saved05[i])))throw Error('Raccordement R05 divergent');
const regions=[...old,e],allPrior=[...prior,...previousLinks],f=generateRegion(pilot,'R06'),links06=[];
if(!same(f,roadsR06))throw Error('Réseau R06 divergent');
for(const n of regions)links06.push(generateRegionalLinks(pilot,n,f,[...regions.filter(x=>x!==n).map(other),...allPrior,...links06]));
const saved06=[roadsR01R06,roadsR02R06,roadsR03R06,roadsR04R06,roadsR05R06];
if(!links06.every((n,i)=>same(n,saved06[i])))throw Error('Raccordement R06 divergent');
const regions07=[...regions,f],prior07=[...allPrior,...links06],g=generateRegion(pilot,'R07'),links07=[];
if(!same(g,roadsR07))throw Error('Réseau R07 divergent');
for(const n of regions07)links07.push(generateRegionalLinks(pilot,n,g,[...regions07.filter(x=>x!==n).map(other),...prior07,...links07]));
const saved07=[roadsR01R07,roadsR02R07,roadsR03R07,roadsR04R07,roadsR05R07,roadsR06R07];
if(!links07.every((n,i)=>same(n,saved07[i])))throw Error('Raccordement R07 divergent');
const regions08=[...regions07,g],prior08=[...prior07,...links07],h=generateRegion(pilot,'R08'),links08=[];
if(!same(h,roadsR08))throw Error('Réseau R08 divergent');
for(const n of regions08)links08.push(generateRegionalLinks(pilot,n,h,[...regions08.filter(x=>x!==n).map(other),...prior08,...links08]));
const saved08=[roadsR01R08,roadsR02R08,roadsR03R08,roadsR04R08,roadsR05R08,roadsR06R08,roadsR07R08];
if(!links08.every((n,i)=>same(n,saved08[i])))throw Error('Raccordement R08 divergent');
const regions09=[...regions08,h],prior09=[...prior08,...links08],j=generateRegion(pilot,'R09'),links=[];
for(const n of regions09)links.push(generateRegionalLinks(pilot,n,j,[...regions09.filter(x=>x!==n).map(other),...prior09,...links]));
if(!links.some(n=>n.routes.length))throw Error('R09 isolée : écriture refusée');
const jobs=[['R09','roadsR09',j],...links.map(n=>[n.regionIds.join('-'),'roads'+n.regionIds.join(''),n])].map(([name,symbol,value])=>{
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
console.log(mode==='--check'?'R09 et raccordements reproductibles.':'Référentiels candidats enregistrés ; vérifier et versionner ensemble.');
