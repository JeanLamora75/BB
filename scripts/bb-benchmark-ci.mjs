import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const full=process.argv.includes('--full');
const root='benchmark-results';await mkdir(root,{recursive:true});
let failures=0;
for(const level of ['A','B','C']){
 const config={teams:['H','O'],levels:[level,level],seed:20261130,warmups:full?10:2,samples:full?100:10,stability:full?50:3};
 const file=root+'/'+level+'.json';await writeFile(file,JSON.stringify(config));
 const run=spawnSync(process.execPath,['scripts/bb-benchmark.mjs','--config',file,'--out',root+'/'+level],{stdio:'inherit'});
 if(run.status!==0)failures++;
}
const rows=[];
for(const level of ['A','B','C']){try{const r=JSON.parse(await readFile(root+'/'+level+'/report.json','utf8'));rows.push({level,status:r.status,summary:r.summary,runtime:r.manifest.runtime});}catch(e){rows.push({level,status:'missing',error:String(e)});failures++;}}
await writeFile(root+'/comparison.json',JSON.stringify({qualification:'diagnostic-only',commit:process.env.GITHUB_SHA??null,rows},null,2));
console.log('BB-PERF-COMPARISON '+JSON.stringify(rows));if(failures)process.exitCode=1;
