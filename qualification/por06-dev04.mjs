import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.POR06_DEV04_CI!=='1')throw Error('Isolated CI only');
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
 studio=await startDataStudio({port:0,db,portraitExperimental:true});
 const {token}=await (await fetch(new URL('/api/config',studio.url))).json();
 const row=async id=>(await pool.query('SELECT *,updated_at::text AS revision FROM public.players WHERE id=$1',[id])).rows[0];
 async function seed(c,p){const {rows:[v]}=await pool.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value,portrait_config,portrait_path) VALUES ('DEV02 Fixture','human','lineman','male',24,6,3,3,8,0,$1,$2) RETURNING id",[c===null?null:JSON.stringify(c),p]);return row(v.id);}
 async function put(v,patch,expected=200,expectedError){
  const res=await fetch(new URL('/api/players/'+v.id,studio.url),{method:'PUT',headers:{'Content-Type':'application/json','x-bb-token':token},body:JSON.stringify({revision:v.revision,...patch})});
  const body=await res.json();assert.equal(res.status,expected,JSON.stringify(body));if(expectedError)assert.equal(body.error,expectedError);return body;
 }
 const fixture=await seed(null,stored);
 const count=async()=>Number((await pool.query('SELECT count(*) FROM public.players')).rows[0].count);
 const initialCount=await count();
 const call=async(action,data,status=200,auth=true)=>{
  const response=await fetch(new URL('/api/portrait-workshop/'+action,studio.url),{method:'POST',headers:{'Content-Type':'application/json',...(auth?{'x-bb-token':token}:{})},body:JSON.stringify(data)});
  assert.equal(response.status,status,await response.clone().text());return response.json();
 };
 const candidate=await call('catalogue',{race:'human',gender:'male'});
 assert.equal(candidate.experimental,true);assert.equal(candidate.generationAllowed,true);assert.equal(candidate.catalogue.status,'candidate');
 await call('generate',{race:'human',gender:'male',existing:false,replace:false},403,false);
 await call('generate',{race:'human',gender:'male',existing:false,replace:false,mode:'qualification'},400);
 console.log('PASS P04-01 explicit server experimental mode and no client override');
 const generated=await call('generate',{race:'human',gender:'male',existing:false,replace:false});
 assert.equal(generated.config.generation.mode,'qualification');
 assert.equal(generated.config.identity.speciesId,'human');
 const verified=await call('validate',{race:'human',gender:'male',config:generated.config});
 assert.deepEqual(verified.config,generated.config);
 const rendered=await call('preview',{race:'human',gender:'male',config:generated.config});
 const png=Buffer.from(rendered.png,'base64');assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);
 await writeFile(join(root,'preview.png'),png);
 console.log('PASS P04-02/04/05 actual POR02 qualification and Pillow PNG 256 without player ID');
 await put(fixture,{portrait_config:generated.config,portrait_path:null},400,'NOT_HOMOLOGATED');
 assert.deepEqual(await row(fixture.id),fixture);
 console.log('PASS P04-09 native production persistence refuses experimental candidate');
 await new Promise((ok,fail)=>{const child=spawn('python',['qualification/por06-dev04.py',studio.url,fixture.id],{stdio:'inherit'});child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('Browser exit '+code)));});
 assert.equal(await count(),initialCount);assert.deepEqual(await row(fixture.id),fixture);assert.deepEqual(await readFile(join(fixtureDir,'native.png')),original);
 console.log('PASS P04-10 player count, persisted row and original bytes unchanged');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
