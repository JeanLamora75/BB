import assert from 'node:assert/strict';
import pg from 'pg';
import {withTransaction} from '../../src/data-studio/transaction.mjs';
import {startDataStudio} from './server.mjs';
import {spawn} from 'node:child_process';
import {savePlayer,listPlayers} from '../../src/data-studio/services/players.mjs';
if(process.env.GITHUB_ACTIONS!=='true'||process.env.BB_PLAYERS_CI!=='1')throw Error('CI isolated fixture required');
const pool=new pg.Pool({host:'127.0.0.1',port:55439,user:'bb_owner',password:'bb_launcher_ci_only',database:'bb_test'});
const db={query:async(sql,values)=>{const c=await pool.connect();try{await c.query('SET ROLE bb_test');return await c.query(sql,values);}finally{c.release();}},check:async()=>({database:'bb_test',role:'bb_test'}),transaction:fn=>withTransaction(pool,async c=>{await c.query('SET LOCAL ROLE bb_test');return fn(c);}),close:()=>pool.end()};
let server;
try{
 const sample={first_name:'Éloïse',last_name:'Qualification',race_id:'human',position_id:'lineman',gender:'female',age:24,ma:6,st:3,ag:3,av:8,value:0,skills:['Block']};
 const p=await savePlayer(db,sample);
 assert.equal(p.status,'active');assert.equal(p.value,0);assert.equal(p.salary,null);
 const list=await listPlayers(db,new URLSearchParams({q:'eloise',race_id:'human',limit:'25'}));
 assert.equal(list.total,1);assert.equal(list.rows[0].id,p.id);
 const updated=await savePlayer(db,{revision:p.revision,xp:7},p.id);assert.equal(updated.xp,7);
 await assert.rejects(savePlayer(db,{revision:p.revision,xp:9},p.id),{status:409});
 await assert.rejects(savePlayer(db,{...sample,profile_id:'orc_lineman'}),{status:400});
 server=await startDataStudio({port:0,db});
 await new Promise((resolve,reject)=>{const child=spawn('python',['scripts/data-studio/qualify-players-browser.py',server.url],{stdio:'inherit'});child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(Error('Browser exit '+code)));});
 console.log('PASS PostgreSQL and Chromium players qualification');
}finally{if(server)await server.close();else await pool.end();}
