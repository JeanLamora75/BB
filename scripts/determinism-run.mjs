import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cases as pilotCases,seedCases,compareCase,runtimeNames,runCase} from './determinism-cases.mjs';
const args=process.argv.slice(2);
if(args.length!==0&&args.length!==2)throw Error('Usage: node scripts/determinism-run.mjs [premiere derniere]');
const cases=args.length?seedCases(Number(args[0]),Number(args[1])):pilotCases;
const root=process.cwd(),out=resolve(root,'determinism-results');
await mkdir(out,{recursive:true});
const report={schema:'bb-determinism-report-v2',range:args.length?args.map(Number):null,commit:process.env.GITHUB_SHA??null,cases,environments:{},comparisons:[]};
const save=()=>writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset="utf-8"><title>BB determinism</title>');return;}
  if(!/^\/(dist|scripts)\/[a-zA-Z0-9_./-]+\.(mjs|js)$/.test(url.pathname)||url.pathname.includes('..')){res.writeHead(404).end();return;}
  const p=resolve(root,'.'+url.pathname);res.setHeader('Content-Type',extname(p)==='.js'||extname(p)==='.mjs'?'text/javascript':'text/plain');res.end(await readFile(p));
 }catch{res.writeHead(404).end();}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
try{
 const node={version:process.version,results:[]};report.environments.node=node;
 for(const c of cases){node.results.push(await runCase(c));await save();}
 const modulePath=process.env.PLAYWRIGHT_MODULE;
 if(!modulePath)throw new Error('PLAYWRIGHT_MODULE requis');
 const {chromium,firefox}=await import(pathToFileURL(modulePath).href);
 for(const [name,engine,options] of [['chrome',chromium,{channel:'chrome',headless:true}],['firefox',firefox,{headless:true}]]){
  const env={version:null,results:[]};report.environments[name]=env;let browser;
  try{
   browser=await engine.launch(options);env.version=browser.version();
   const page=await browser.newPage();await page.goto('http://127.0.0.1:'+server.address().port);
   env.userAgent=await page.evaluate(()=>navigator.userAgent);
   for(const c of cases){
    try{env.results.push(await page.evaluate(async c=>{const {runCase}=await import('/scripts/determinism-cases.mjs');return runCase(c);},c));}
    catch(e){env.results.push({case:c,status:'failure',error:String(e)});}
    await save();
   }
  }catch(e){env.error=String(e);}finally{await browser?.close();await save();}
 }
 for(const c of cases){
  const entries=runtimeNames.map(n=>report.environments[n]?.results.find(r=>r.case.id===c.id));
  report.comparisons.push(compareCase(c,entries));
  console.log('BB-DET '+JSON.stringify(report.comparisons.at(-1)));
 }
 console.log('BB-RUNTIMES '+JSON.stringify(Object.fromEntries(Object.entries(report.environments).map(([k,v])=>[k,{version:v.version,error:v.error??null,userAgent:v.userAgent??null}]))));
 await save();
 console.log('BB-DET-SUMMARY '+JSON.stringify({expected:cases.length,pass:report.comparisons.filter(c=>c.pass).length,fail:report.comparisons.filter(c=>!c.pass).length}));
 if(report.comparisons.length!==cases.length||report.comparisons.some(c=>!c.pass))process.exitCode=1;
}catch(e){report.error=String(e);await save();console.error(e);process.exitCode=1;}finally{server.close();}
