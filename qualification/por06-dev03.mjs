import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.POR06_DEV03_CI!=='1')throw Error('Isolated CI only');
const root=await realpath(await mkdtemp(join(tmpdir(),'bb-por06-modes-')));
const fixtureDir=resolve('assets/portraits/por06-dev02-ci-'+root.split('/').pop());
const stored='assets/portraits/'+fixtureDir.split('/').pop()+'/native.png';
const pool=new pg.Pool({connectionString:process.env.POR06_DATABASE_URL});
let studio,fixtureCreated=false;
try{
 await mkdir(fixtureDir);fixtureCreated=true;
 await copyFile('src/portraits/n01/N01-512-lossless.png',join(fixtureDir,'native.png'));
 const original=await readFile(join(fixtureDir,'native.png'));
 // Generate a contract-valid candidate as a write-validation fixture, never as a production render.
 const gen=spawnSync('python',['-c',`import json
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
g=Generator(Path.cwd().resolve()).generate("human","male",mode="qualification",seed="por05-ca91-studio")
assert g["ok"],g
print(json.dumps(g["config"]))`],{encoding:'utf8',timeout:120000});
 assert.equal(gen.status,0,gen.stderr||String(gen.error));const config=JSON.parse(gen.stdout);
 await pool.query('CREATE ROLE bb_app');await pool.query('CREATE ROLE bb_test');
 for(const name of ['schema.sql','qualification.sql','geography-v1.sql','places-v1.sql','players-v1.sql'])await pool.query(await readFile(new URL('../data/schema/'+name,import.meta.url),'utf8'));
 process.env.BB_PORTRAIT_CACHE_ROOT=join(root,'studio-cache');process.env.BB_PORTRAIT_PYTHON='python';
 const db={query:(sql,args)=>pool.query(sql,args),transaction:fn=>withTransaction(pool,fn),check:async()=>({database:'bb_test',role:'bb_owner'}),close:()=>pool.end()};
 studio=await startDataStudio({port:0,db});
 const {token}=await (await fetch(new URL('/api/config',studio.url))).json();
 const row=async id=>(await pool.query('SELECT *,updated_at::text AS revision FROM public.players WHERE id=$1',[id])).rows[0];
 async function seed(c,p){const {rows:[v]}=await pool.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value,portrait_config,portrait_path) VALUES ('DEV02 Fixture','human','lineman','male',24,6,3,3,8,0,$1,$2) RETURNING id",[c===null?null:JSON.stringify(c),p]);return row(v.id);}
 async function put(v,patch,expected=200,expectedError){
  const res=await fetch(new URL('/api/players/'+v.id,studio.url),{method:'PUT',headers:{'Content-Type':'application/json','x-bb-token':token},body:JSON.stringify({revision:v.revision,...patch})});
  const body=await res.json();assert.equal(res.status,expected,JSON.stringify(body));if(expectedError)assert.equal(body.error,expectedError);return body;
 }
 const fixture=await seed(config,null);
 const request=async(action,data,expected=200,headers={'x-bb-token':token})=>{
  const response=await fetch(new URL('/api/portrait-workshop/'+action,studio.url),{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
  assert.equal(response.status,expected,await response.clone().text());return response.json();
 };
 await request('catalogue',{race:'human',gender:'male'},403,{});
 for(const race of ['human','orc','elf','dwarf']){
  for(const gender of ['male','female']){
   const {catalogue,generationAllowed}=await request('catalogue',{race,gender});
   assert.equal(catalogue.speciesId,race);assert.equal(catalogue.gender,gender);assert.equal(catalogue.status,gender==='male'?'candidate':'unavailable');assert.equal(generationAllowed,false);
  }
 }
 console.log('PASS DEV03 native catalogue identity and eight statuses');
 assert.equal((await request('generate',{race:'human',gender:'male',existing:false,replace:false},400)).error,'NOT_HOMOLOGATED');
 assert.equal((await request('generate',{race:'human',gender:'female',existing:false,replace:false},400)).error,'CATALOGUE_UNAVAILABLE');
 assert.equal((await request('generate',{race:'human',gender:'male',existing:false,replace:false,mode:'qualification'},400)).error,'INVALID_REQUEST');
 console.log('PASS DEV03 production refusals and no client qualification override');
 // Fresh session/server for validation and browser so catalogue quota is not exceeded.
 await studio.close();studio=null;
 const pool2=new pg.Pool({connectionString:process.env.POR06_DATABASE_URL});
 const db2={query:(sql,args)=>pool2.query(sql,args),transaction:fn=>withTransaction(pool2,fn),check:async()=>({database:'bb_test',role:'bb_owner'}),close:()=>pool2.end()};
 studio=await startDataStudio({port:0,db:db2});
 const token2=(await (await fetch(new URL('/api/config',studio.url))).json()).token;
 assert.equal((await request('validate',{race:'human',gender:'male',config:{legacy:true}},400,{'x-bb-token':token2})).error,'INVALID_STRUCTURE');
 assert.equal((await request('validate',{race:'human',gender:'male',config},400,{'x-bb-token':token2})).error,'NOT_HOMOLOGATED');
 assert.equal((await request('validate',{race:'orc',gender:'male',config},400,{'x-bb-token':token2})).error,'IDENTITY_MISMATCH');
 const after=(await pool2.query('SELECT *,updated_at::text AS revision FROM public.players WHERE id=$1',[fixture.id])).rows[0];assert.deepEqual(after,fixture);
 console.log('PASS DEV03 server JSON validation and persisted row unchanged');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
