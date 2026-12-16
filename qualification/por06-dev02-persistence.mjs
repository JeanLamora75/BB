import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,mkdir,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.POR06_DEV02_CI!=='1')throw Error('Isolated CI only');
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
 const cases=[[null,null,config,null],[null,null,null,stored],[config,null,null,null],[config,null,null,stored],[null,stored,config,null],[null,stored,null,null],[config,stored,config,null],[{legacy:true},stored,null,stored],[{legacy:true},stored,null,null]];
 for(const [i,[beforeConfig,beforePath,afterConfig,afterPath]] of cases.entries()){
  const v=await seed(beforeConfig,beforePath);const patch={portrait_config:afterConfig,portrait_path:afterPath};
  if(afterConfig!==null){
   await put(v,patch,400,'NOT_HOMOLOGATED');assert.deepEqual(await row(v.id),v);
   console.log('PASS production refusal TR06-'+String(i+1).padStart(2,'0')+'; unchanged row');
   continue;
  }
  const result=await put(v,patch);const actual=await row(v.id);
  assert.deepEqual(actual.portrait_config,result.portrait_config);assert.equal(actual.portrait_path,afterPath);
  assert.equal(actual.portrait_config===null,afterConfig===null);assert.equal(actual.first_name,v.first_name);
  assert.equal(actual.xp,v.xp);assert.equal(actual.id,v.id);
  if(afterConfig!==null)assert.deepEqual(actual.portrait_config.identity,afterConfig.identity);
  console.log('PASS atomic TR06-'+String(i+1).padStart(2,'0'));
 }
 // Direct API attempts: rejection and full row preservation.
 let v=await seed({legacy:true},stored);await put(v,{xp:17});let a=await row(v.id);assert.equal(a.xp,17);assert.deepEqual(a.portrait_config,v.portrait_config);assert.equal(a.portrait_path,stored);
 console.log('PASS unchanged historical ambiguity with non-graphic save');
 for(const patch of [{portrait_config:config,portrait_path:null},{gender:'female'},{portrait_config:null,portrait_path:'assets/portraits/cache/a.png'},{portrait_config:null,portrait_path:'assets/portraits/missing-por06-dev02.png'}]){
  v=await row(v.id);const res=await fetch(new URL('/api/players/'+v.id,studio.url),{method:'PUT',headers:{'Content-Type':'application/json','x-bb-token':token},body:JSON.stringify({revision:v.revision,...patch})});const body=await res.json();assert.ok([400,404].includes(res.status),JSON.stringify(body));if(patch.portrait_config===config)assert.equal(body.error,'NOT_HOMOLOGATED');assert.deepEqual(await row(v.id),v);
 }
 v=await seed(null,null);await put(v,{portrait_config:config,portrait_path:stored},400,'AMBIGUOUS_MODE');assert.deepEqual(await row(v.id),v);
 await put(v,{xp:1});const newest=await row(v.id);await put(v,{portrait_path:stored},409);assert.deepEqual(await row(v.id),newest);
 assert.deepEqual(await readFile(join(fixtureDir,'native.png')),original);
 console.log('PASS production guard, invalid writes, stale revision, original bytes and rollback');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
