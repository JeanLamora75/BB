import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,mkdir,copyFile,writeFile,symlink} from 'node:fs/promises';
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
 let gate=null;
 const db={query:async(sql,args)=>{const value=await pool.query(sql,args);if(gate&&sql.startsWith('SELECT *, updated_at::text AS revision FROM public.players WHERE id=$1')&&args?.[0]===gate.id){const g=gate;gate=null;g.enter();await g.release;}return value;},transaction:fn=>withTransaction(pool,fn),check:async()=>({database:'bb_test',role:'bb_owner'}),close:()=>pool.end()};
 studio=await startDataStudio({port:0,db});
 const {token}=await (await fetch(new URL('/api/config',studio.url))).json();
 const row=async id=>(await pool.query('SELECT *,updated_at::text AS revision FROM public.players WHERE id=$1',[id])).rows[0];
 async function seed(c,p){const {rows:[v]}=await pool.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value,portrait_config,portrait_path) VALUES ('DEV02 Fixture','human','lineman','male',24,6,3,3,8,0,$1,$2) RETURNING id",[c===null?null:JSON.stringify(c),p]);return row(v.id);}
 async function named(name,c,p){const v=await seed(c,p);await pool.query('UPDATE public.players SET first_name=$1 WHERE id=$2',[name,v.id]);return row(v.id);}
 const a=await named('Residual A',{legacy:true},stored);
 const b=await named('Residual B',config,'assets/portraits/por06-residual-missing.png');
 const c=await named('Residual C',{...config,provenance:{...config.provenance,catalogueSha256:'f'.repeat(64)}},'assets/portraits/cache/a.png');
 await symlink(join(fixtureDir,'native.png'),join(fixtureDir,'link.png'));
 const d=await named('Residual D',{legacy:true},stored.replace('native.png','link.png'));
 const q=await named('Residual Quota',null,null);
 const fixtures=[a,b,c,d,q];
 const endpoint=v=>new URL('/api/players/'+v.id+'/portrait-history?revision='+encodeURIComponent(v.revision),studio.url);
 const get=v=>fetch(endpoint(v),{headers:{'x-bb-token':token},signal:AbortSignal.timeout(15000)});
 const hold=id=>{let enter,release;const entered=new Promise(r=>enter=r),released=new Promise(r=>release=r);gate={id,enter,release:released};return {entered,release};};
 const h=hold(a.id),first=get(a);
 try{
  await Promise.race([h.entered,new Promise((_,reject)=>setTimeout(()=>reject(Error('DB read gate not reached')),5000))]);
  const simultaneous=await get(b);assert.equal(simultaneous.status,429);assert.deepEqual(await simultaneous.json(),{error:'Diagnostic temporairement indisponible'});
  console.log('PASS QR13-02 concurrent request rejected');
  await pool.query('UPDATE public.players SET xp=xp+1, updated_at=clock_timestamp() WHERE id=$1',[a.id]);
 }finally{h.release();}
 const obsolete=await first;assert.equal(obsolete.status,409);assert.deepEqual(await obsolete.json(),{error:'Révision obsolète'});
 const afterA=await row(a.id);assert.equal(afterA.xp,a.xp+1);assert.deepEqual(afterA.portrait_config,a.portrait_config);assert.equal(afterA.portrait_path,a.portrait_path);
 console.log('PASS QR13-05 revision changed during diagnostic');
 const uncertain=await get(d);assert.equal(uncertain.status,200);const u=await uncertain.json();assert.deepEqual(u.personalized,{status:'unverified',code:'CUSTOM_REJECTED',render:'not_verified'});assert.deepEqual(await row(d.id),d);
 console.log('PASS QR13-06 secure reader ambiguous rejection remains unverified');
 // Browser covers only newly required states and delayed/error responses.
 await new Promise((ok,fail)=>{const child=spawn('python',['qualification/por06-dev02-residual.py',studio.url,a.id,b.id,c.id,d.id],{stdio:'inherit'});child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('Browser exit '+code)));});
 // Fresh service instance for deterministic quota window; no sleep or previous-request assumptions.
 await studio.close();studio=null;
 const quotaPool=new pg.Pool({connectionString:process.env.POR06_DATABASE_URL});
 const quotaDb={query:(sql,args)=>quotaPool.query(sql,args),transaction:fn=>withTransaction(quotaPool,fn),check:async()=>({database:'bb_test',role:'bb_owner'}),close:()=>quotaPool.end()};
 studio=await startDataStudio({port:0,db:quotaDb});
 const quotaToken=(await (await fetch(new URL('/api/config',studio.url))).json()).token;
 for(let i=0;i<12;i++){const res=await fetch(endpoint(q),{headers:{'x-bb-token':quotaToken}});assert.equal(res.status,200,'quota request '+(i+1));await res.json();}
 const excess=await fetch(endpoint(q),{headers:{'x-bb-token':quotaToken}});assert.equal(excess.status,429);assert.deepEqual(await excess.json(),{error:'Diagnostic temporairement indisponible'});
 console.log('PASS QR13-01 twelve requests allowed, thirteenth refused');
 const finalRow=async id=>(await quotaPool.query('SELECT *,updated_at::text AS revision FROM public.players WHERE id=$1',[id])).rows[0];
 for(const v of [afterA,...fixtures.slice(1)])assert.deepEqual(await finalRow(v.id),v);
 assert.deepEqual(await readFile(join(fixtureDir,'native.png')),original);
 console.log('PASS residual integrity: only deliberate external revision change, original bytes unchanged');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
