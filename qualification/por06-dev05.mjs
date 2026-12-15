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
 const listed=await call('list',{q:jpeg,format:'jpeg'});assert.equal(listed.rows.length,1);
 const verified=await call('verify',{path:jpeg});assert.equal(verified.format,'jpeg');assert.equal(verified.bytes,bytes.length);console.log('PASS JPEG verified metadata');
 const preview=await call('preview',{path:jpeg,digest:verified.digest});const png=Buffer.from(preview.png,'base64');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),256);
 await call('verify',{path:'../private.jpg'},404);
 const webp=stored.replace('native.png','native.webp');await sharp(original).webp().toFile(join(fixtureDir,'native.webp'));
 const {readPlayerPortrait}=await import('../src/data-studio/services/player-portraits.mjs');
 for(const [path,format] of [[stored,'png'],[webp,'webp']]){const source=await readPlayerPortrait(path);assert.equal(source.format,format);assert.ok(Buffer.isBuffer(source.bytes));}
 const invalid=join(fixtureDir,'invalid.png');await writeFile(invalid,Buffer.from('not an image'));await assert.rejects(readPlayerPortrait(stored.replace('native.png','invalid.png')),e=>e.status===404);
 console.log('PASS PNG and WebP native decoding, invalid source refused');
 const payload={first_name:'DEV05 Fixture',race_id:'human',gender:'male',position_id:'lineman',age:24,ma:6,st:3,ag:3,av:8,value:0,portrait_path:jpeg,portraitDigest:verified.digest};
 const save=async(expected)=>{const response=await fetch(new URL('/api/players',studio.url),{method:'POST',headers:{'Content-Type':'application/json','x-bb-token':token},body:JSON.stringify(payload)});const result=await response.json();assert.equal(response.status,expected,JSON.stringify(result));return result;};
 await sharp(original).resize(256,256).jpeg().toFile(jpegFile);
 await save(409);assert.equal(Number((await pool.query('SELECT count(*) FROM public.players')).rows[0].count),0);
 await writeFile(jpegFile,bytes);const saved=await save(201);assert.equal(saved.portrait_path,jpeg);
 assert.deepEqual(await readFile(jpegFile),bytes);assert.deepEqual(await readFile(join(fixtureDir,'native.png')),original);
 console.log('PASS DEV06-05 JPEG, native metadata, PNG preview, traversal refusal, modified source refusal and unchanged originals');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
