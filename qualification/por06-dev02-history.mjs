import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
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
 const malformed=await seed({legacy:true},stored);
 const missing=await seed(config,'assets/portraits/por06-missing.png');
 const denied=await seed({...config,provenance:{...config.provenance,catalogueSha256:'f'.repeat(64)}},'assets/portraits/cache/a.png');
 const empty=await seed(null,null);
 const fixtures=[malformed,missing,denied,empty];
 const endpoint=v=>new URL('/api/players/'+v.id+'/portrait-history?revision='+encodeURIComponent(v.revision),studio.url);
 const get=async(v,headers={'x-bb-token':token},expected=200)=>{
  const response=await fetch(endpoint(v),{headers});assert.equal(response.status,expected);assert.equal(response.headers.get('cache-control'),'no-store');return response.json();
 };
 await get(malformed,{},403);await get(malformed,{'x-bb-token':'bad'},403);
 await get(malformed,{'x-bb-token':token,origin:'https://example.test'},403);
 const post=await fetch(endpoint(malformed),{method:'POST',headers:{'x-bb-token':token}});assert.equal(post.status,405);
 const stale=new URL(endpoint(malformed));stale.searchParams.set('revision','2000-01-01T00:00:00Z');assert.equal((await fetch(stale,{headers:{'x-bb-token':token}})).status,409);
 const injected=new URL(endpoint(malformed));injected.searchParams.set('portrait_path',stored);assert.equal((await fetch(injected,{headers:{'x-bb-token':token}})).status,400);
 console.log('PASS authorization, origin, methods, revision and input boundary');
 const expected=[['invalid','verified'],['not_homologated','unavailable'],['unavailable','denied'],['absent','absent']];
 for(const [i,v] of fixtures.entries()){
  const data=await get(v);assert.deepEqual(Object.keys(data).sort(),['configuration','personalized','playerId','revision'].sort());
  assert.equal(data.playerId,v.id);assert.equal(data.revision,v.revision);
  assert.deepEqual([data.configuration.status,data.personalized.status],expected[i],JSON.stringify(data));
  for(const source of [data.configuration,data.personalized]){assert.deepEqual(Object.keys(source).sort(),['code','render','status']);assert.equal(source.render,'not_verified');}
  assert.deepEqual(await row(v.id),v);
  console.log('PASS historical diagnostics '+expected[i].join('/'));
 }
 // Name the browser fixture uniquely without changing its historical sources.
 await pool.query("UPDATE public.players SET first_name='History Browser' WHERE id=$1",[malformed.id]);
 const browserFixture=await row(malformed.id);
 await new Promise((ok,fail)=>{const child=spawn('python',['qualification/por06-dev02-history.py',studio.url,browserFixture.id],{stdio:'inherit'});child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('Browser exit '+code)));});
 assert.deepEqual(await row(malformed.id),browserFixture);
 for(const v of fixtures.slice(1))assert.deepEqual(await row(v.id),v);
 assert.deepEqual(await readFile(join(fixtureDir,'native.png')),original);
 console.log('PASS read-only history diagnostics: persisted rows and original unchanged');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
