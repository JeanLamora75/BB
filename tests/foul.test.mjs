import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function fixture(seed,bribes=[0,0]){return new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',bribes,setup:[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))],ballCell:cell(7,7),kickoff:{kind:'invasion',targets:[16],rolls:[{id:16,roll:6}]}});}
function find(pred){for(let seed=0;seed<10000;seed++){const r=Rng.fromSeed(seed,0),a=r.die(6),b=r.die(6),c=r.die(6);if(pred(a,b,c))return seed;}throw Error('seed');}
test('foul rejects standing opponent and consumes no dice',()=>{const d=fixture(1);d.begin(0,'foul');assert.throws(()=>d.foul(17));assert.equal(d.events().filter(e=>e.type==='foul-armor').length,0);});
test('armor double detects foul even without armor break',()=>{const d=fixture(find((a,b)=>a===1&&b===1));d.begin(0,'foul');d.foul(16);assert.equal(d.foulPending,0);assert.throws(()=>d.endTurn());assert.throws(()=>d.resolveEjection(true));d.resolveEjection(false);assert.equal(d.player(0).status,'ejected');assert.equal(d.turnover,true);d.assertConsistent();});
test('successful bribe prevents ejection and turnover',()=>{const d=fixture(find((a,b,c)=>a===1&&b===1&&c>=2),[1,0]);d.begin(0,'foul');d.foul(16);d.resolveEjection(true);assert.equal(d.player(0).status,'standing');assert.equal(d.turnover,false);assert.deepEqual(d.bribes,[0,0]);assert.throws(()=>d.begin(1,'foul'));});
test('failed bribe is consumed and ejection stands',()=>{const d=fixture(find((a,b,c)=>a===1&&b===1&&c===1),[1,0]);d.begin(0,'foul');d.foul(16);d.resolveEjection(true);assert.equal(d.player(0).status,'ejected');assert.deepEqual(d.bribes,[0,0]);assert.equal(d.turnover,true);});
test('foul without doubles or armor break ends action without turnover',()=>{const d=fixture(find((a,b)=>a===1&&b===2));d.begin(0,'foul');d.foul(16);assert.equal(d.foulPending,null);assert.equal(d.activation,null);assert.equal(d.turnover,false);assert.throws(()=>d.begin(1,'foul'));});

test('natural injury double triggers ejection even with unequal armor dice',()=>{let seed=0;for(;seed<10000;seed++){const r=Rng.fromSeed(seed,0),a=r.die(6),b=r.die(6),c=r.die(6),e=r.die(6);if(a===5&&b===6&&c===e)break;}assert.ok(seed<10000);const d=fixture(seed);d.begin(0,'foul');d.foul(16);assert.ok(d.events().some(e=>e.type==='foul-injury'&&e.data.die1===e.data.die2));assert.equal(d.foulPending,0);d.resolveEjection(false);assert.equal(d.turnover,true);d.assertConsistent();});
test('foul support counts marked defensive players as ineligible',()=>{const d=fixture(1);d.begin(0,'foul');d.foul(16);const e=d.events().find(e=>e.type==='foul-armor');assert.equal(e.data.defensive,0);assert.equal(e.data.offensive,0);});
