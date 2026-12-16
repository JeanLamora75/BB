import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.POR06_DEV07_CI!=='1')throw Error('Isolated CI only');
const root=await realpath(await mkdtemp(join(tmpdir(),'bb-por06-modes-')));
const fixtureDir=resolve('assets/portraits/por06-dev02-ci-'+root.split('/').pop());
const stored='assets/portraits/'+fixtureDir.split('/').pop()+'/native.png';
const pool=new pg.Pool({connectionString:process.env.POR06_DATABASE_URL});
let studio,fixtureCreated=false;
try{
 await mkdir(fixtureDir);fixtureCreated=true;
 await copyFile('src/portraits/n01/N01-512-lossless.png',join(fixtureDir,'native.png'));
 const original=await readFile(join(fixtureDir,'native.png'));
 const {default:sharp}=await import('sharp');
 const jpeg=stored.replace('native.png','native.jpg'),jpegFile=join(fixtureDir,'native.jpg');
 await sharp(original).resize(512,512).jpeg().toFile(jpegFile);
 const bytes=await readFile(jpegFile);
 await pool.query('CREATE ROLE bb_app');await pool.query('CREATE ROLE bb_test');
 for(const name of ['schema.sql','qualification.sql','geography-v1.sql','places-v1.sql','players-v1.sql'])await pool.query(await readFile(new URL('../data/schema/'+name,import.meta.url),'utf8'));
 process.env.BB_PORTRAIT_CACHE_ROOT=join(root,'studio-cache');process.env.BB_PORTRAIT_PYTHON='python';
 const db={query:(sql,args)=>pool.query(sql,args),transaction:fn=>withTransaction(pool,fn),check:async()=>({database:'bb_test',role:'bb_owner'}),close:()=>pool.end()};
 studio=await startDataStudio({port:0,db,portraitExperimental:false});
 const {token}=await (await fetch(new URL('/api/config',studio.url))).json();
 const {rows:[player]}=await pool.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value,portrait_path) VALUES ('DEV07 Fixture','human','lineman','male',24,6,3,3,8,0,$1) RETURNING id",[stored]);
 const before=(await pool.query('SELECT * FROM public.players WHERE id=$1',[player.id])).rows[0];
 // The earlier authorization and write-refusal assertions are acquired.
 // Exercise the remaining workshop budget, using the native server catalogue.
 const statuses=[];
 for(let i=0;i<13;i++){
  const response=await fetch(new URL('/api/portrait-workshop/catalogue',studio.url),{method:'POST',headers:{'Content-Type':'application/json','x-bb-token':token},body:JSON.stringify({race:'human',gender:'male'})});
  statuses.push(response.status);const result=await response.json();
  if(i===12){assert.equal(response.status,429);assert.equal(result.error,'Atelier temporairement indisponible');}
 }
 assert.ok(statuses.slice(0,12).every(x=>x===200),JSON.stringify(statuses));
 console.log('PASS DEV06-07 workshop 12/min budget and bounded saturation diagnostic');
 await new Promise((ok,fail)=>{const child=spawn('python',['qualification/por06-dev07.py',studio.url,player.id],{stdio:'inherit'});child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('Browser exit '+code)));});
 assert.deepEqual((await pool.query('SELECT * FROM public.players WHERE id=$1',[player.id])).rows[0],before);
 assert.deepEqual(await readFile(join(fixtureDir,'native.png')),original);
 console.log('PASS DEV06-07 persisted player and original unchanged');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
