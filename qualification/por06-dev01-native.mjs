import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import pg from 'pg';
import {startDataStudio} from '../scripts/data-studio/server.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.POR06_NATIVE_CI!=='1')throw Error('Isolated CI only');
const root=await realpath(await mkdtemp(join(tmpdir(),'bb-por06-native-')));
const fixtureDir=resolve('assets/portraits/por06-ci-'+root.split('/').pop());
const stored='assets/portraits/'+fixtureDir.split('/').pop()+'/native.png';
const pool=new pg.Pool({connectionString:process.env.POR06_DATABASE_URL});
let studio,fixtureCreated=false;
try{
 await mkdir(fixtureDir);fixtureCreated=true;
 const code=`import sys
from pathlib import Path
from scripts.portraits.v2.por02.generator import Generator
from scripts.portraits.v2.por03.composer import Composer
from scripts.portraits.v2.por04_cache import DiskCache, PortraitCache
root=Path.cwd().resolve()
g=Generator(root).generate("human","male",mode="qualification",seed="por05-ca91-studio")
assert g["ok"],g
cache=PortraitCache(DiskCache(Path(sys.argv[1]),root),Composer(root))
v=cache.render({"config":g["config"],"context":{},"mode":"qualification"},512,"png","lossless")
Path(sys.argv[2]).write_bytes(v["bytes"])`;
 const gen=spawnSync('python',['-c',code,join(root,'fixture-cache'),join(fixtureDir,'native.png')],{encoding:'utf8',timeout:120000});
 assert.equal(gen.status,0,gen.stderr||String(gen.error));
 const original=await readFile(join(fixtureDir,'native.png'));
 await pool.query('CREATE ROLE bb_app');await pool.query('CREATE ROLE bb_test');
 for(const name of ['schema.sql','qualification.sql','geography-v1.sql','places-v1.sql','players-v1.sql'])await pool.query(await readFile(new URL('../data/schema/'+name,import.meta.url),'utf8'));
 const {rows:[player]}=await pool.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value,portrait_path) VALUES ('POR06 Native','human','lineman','male',24,6,3,3,8,0,$1) RETURNING *",[stored]);
 await pool.query("INSERT INTO public.players(first_name,race_id,position_id,gender,age,ma,st,ag,av,value) VALUES ('POR06 Neutral','human','lineman','male',24,6,3,3,8,0)");
 process.env.BB_PORTRAIT_CACHE_ROOT=join(root,'studio-cache');process.env.BB_PORTRAIT_PYTHON='python';
 const db={query:(sql,args)=>pool.query(sql,args),check:async()=>({database:'bb_test',role:'bb_owner'}),close:()=>pool.end()};
 studio=await startDataStudio({port:0,db});
 await new Promise((ok,fail)=>{const child=spawn('python',['qualification/por06-dev01-native.py',studio.url,player.id],{stdio:'inherit'});child.on('error',fail);child.on('exit',code=>code===0?ok():fail(Error('Browser exit '+code)));});
 const {rows:[after]}=await pool.query('SELECT * FROM public.players WHERE id=$1',[player.id]);
 assert.deepEqual(after,player);assert.deepEqual(await readFile(join(fixtureDir,'native.png')),original);
 console.log('PASS persisted row and original bytes unchanged');
}finally{try{if(studio)await studio.close();else await pool.end();}finally{if(fixtureCreated)await rm(fixtureDir,{recursive:true,force:true});await rm(root,{recursive:true,force:true});}}
