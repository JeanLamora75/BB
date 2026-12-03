import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {seedCases,compareCase,runtimeNames} from './determinism-cases.mjs';
const input=resolve(process.argv[2]??'campaign-input'),output=resolve(process.argv[3]??'campaign-results');
const expected=seedCases(1,100),problems=[],batches=[],all=new Map(),versions=Object.fromEntries(runtimeNames.map(n=>[n,new Set()]));
const expectedCommit=process.env.GITHUB_SHA??null;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(let batch=1;batch<=10;batch++){
 const first=(batch-1)*10+1,last=batch*10;
 const name='bb-det-'+String(batch).padStart(2,'0');
 let report;
 try{report=JSON.parse(await readFile(join(input,name,'report.json'),'utf8'));}
 catch(e){problems.push({batch,kind:'missing-or-invalid-report',error:String(e)});continue;}
 const cases=seedCases(first,last),expectedIds=new Set(cases.map(c=>c.id));
 if(report.schema!=='bb-determinism-report-v2'||!equal(report.range,[first,last])||!equal(report.cases,cases))problems.push({batch,kind:'manifest-mismatch'});
 if(expectedCommit&&report.commit!==expectedCommit)problems.push({batch,kind:'commit-mismatch',actual:report.commit});
 if(report.error)problems.push({batch,kind:'runner-error',error:report.error});
 const record={batch,range:[first,last],commit:report.commit,environments:{}};
 for(const n of runtimeNames){
  const env=report.environments?.[n];
  record.environments[n]={version:env?.version??null,userAgent:env?.userAgent??null,error:env?.error??null};
  if(!env?.version||env.error)problems.push({batch,runtime:n,kind:'environment-error',error:env?.error??'Version absente'});
  else versions[n].add(env.version);
  for(const row of env?.results??[]){
   const id=row?.case?.id,key=n+':'+id;
   if(!expectedIds.has(id)){problems.push({batch,runtime:n,kind:'unexpected-case',id});continue;}
   if(all.has(key)){problems.push({batch,runtime:n,kind:'duplicate-case',id});continue;}
   all.set(key,row);
  }
 }
 batches.push(record);
}
try{for(const name of await readdir(input))if(!/^bb-det-(0[1-9]|10)$/.test(name))problems.push({kind:'unexpected-artifact',name});}catch(e){problems.push({kind:'input-error',error:String(e)});}
for(const n of runtimeNames)if(versions[n].size!==1)problems.push({kind:'version-mismatch',runtime:n,versions:[...versions[n]]});
const comparisons=expected.map(c=>({...compareCase(c,runtimeNames.map(n=>all.get(n+':'+c.id))),case:c}));
const failures=comparisons.filter(c=>!c.pass);
const runtimeCounts=Object.fromEntries(runtimeNames.map(n=>[n,{success:expected.filter(c=>all.get(n+':'+c.id)?.status==='success').length,failure:expected.filter(c=>all.has(n+':'+c.id)&&all.get(n+':'+c.id)?.status!=='success').length,missing:expected.filter(c=>!all.has(n+':'+c.id)).length}]));
const summary={expected:600,expectedExecutions:1800,pass:comparisons.filter(c=>c.pass).length,fail:failures.length,receivedBatches:batches.length,runtimeCounts,problems:problems.length};
const report={schema:'bb-determinism-campaign-v1',commit:expectedCommit,summary,batches,problems,comparisons,results:expected.map(c=>({case:c,runtimes:Object.fromEntries(runtimeNames.map(n=>[n,all.get(n+':'+c.id)??null]))}))};
await mkdir(output,{recursive:true});
await writeFile(join(output,'consolidated.json'),JSON.stringify(report,null,2));
await writeFile(join(output,'summary.json'),JSON.stringify({summary,problems,failures},null,2));
await writeFile(join(output,'comparisons.csv'),['id,seed,pass,node,chrome,firefox,differences',...comparisons.map(c=>[c.id,c.case.seed,c.pass,...c.statuses,c.differences.join(';')].join(','))].join('\n')+'\n');
console.log('BB-CAMPAIGN-SUMMARY '+JSON.stringify(summary));
for(const p of problems)console.log('BB-CAMPAIGN-PROBLEM '+JSON.stringify(p));
for(const f of failures)console.log('BB-CAMPAIGN-FAIL '+JSON.stringify(f));
if(failures.length||problems.length||batches.length!==10)process.exitCode=1;
