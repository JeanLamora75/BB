import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,mkdir,copyFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
import {withTransaction} from '../src/data-studio/transaction.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.POR06_DEV05_CI!=='1')throw Error('Isolated CI only');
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
 const call=async(action,data,expected=200)=>{
 const response=await fetch(new URL('/api/portrait-library/'+action,studio.url),{method:'POST',headers:{'Content-Type':'application/json','x-bb-token':token},body:JSON.stringify(data)});const result=await response.json();assert.equal(response.status,expected,JSON.stringify(result));return result;
 };
 // Residual format and pagination scenarios only.
 const {readPlayerPortrait}=await import('../src/data-studio/services/player-portraits.mjs');
 const {default:fs}=await import('node:fs/promises');
 const prefix=stored.slice(0,stored.lastIndexOf('/')+1);
 // A valid two-frame GIF converted by the native encoder into animated WebP.
 const gif=Buffer.from('47494638396101000100800000000000ffffff21f904000a0000002c000000000100010000020244010021f904000a0000002c00000000010001000002024c01003b','hex');
 const animated=await sharp(gif,{animated:true}).webp({loop:0,delay:[100,100]}).toBuffer();
 const animationMeta=await sharp(animated,{animated:true}).metadata();
 assert.equal(animationMeta.pages,2);
 await writeFile(join(fixtureDir,'animated.webp'),animated);
 await assert.rejects(readPlayerPortrait(prefix+'animated.webp'),e=>e.status===404);
 console.log('PASS DEV06-05 valid two-frame WebP rejected');
 for(let i=0;i<13;i++)await writeFile(join(fixtureDir,'page-'+String(i).padStart(2,'0')+'.jpg'),bytes);
 await writeFile(join(fixtureDir,'page-13.png'),original);
 const first=await call('list',{q:prefix+'page-',format:'jpeg',page:1});
 const second=await call('list',{q:prefix+'page-',format:'jpeg',page:2});
 assert.equal(first.rows.length,12);assert.equal(first.hasMore,true);
 assert.equal(second.rows.length,1);assert.equal(second.hasMore,false);
 assert.equal(new Set([...first.rows,...second.rows].map(x=>x.path)).size,13);
 assert.ok([...first.rows,...second.rows].every(x=>x.format==='jpeg'));
 assert.deepEqual(await readFile(jpegFile),bytes);
 console.log('PASS DEV06-05 bounded pagination and native format filtering');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
