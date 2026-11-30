import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
function fixture(predicate,ball=cell(7,7)){let seed=0;for(;seed<10000;seed++){const r=Rng.fromSeed(seed,0);if(predicate(r.die(6),r.die(6),r.die(6)))break;}assert.ok(seed<10000);return new Drive({teams:[TEAMS[2],TEAMS[0]],first:0,seed,weather:'nice',setup,ballCell:ball});}
test('Leap costs two movement points and is limited to once per turn',()=>{const d=fixture(a=>a>=3);d.begin(9,'move');d.leap(cell(6,8));assert.equal(d.player(9).cell,cell(6,8));assert.equal(d.player(9).spent,2);assert.throws(()=>d.leap(cell(5,8)));d.finishAction();d.endTurn();d.endTurn();d.begin(9,'move');assert.equal(d.player(9).leapUsed,false);d.assertConsistent();});
test('Leap failure knocks player down at landing square and triggers turnover',()=>{const d=fixture(a=>a===1);d.begin(9,'move');d.leap(cell(6,8));assert.equal(d.pending.check,'leap');assert.equal(d.pending.required,3);assert.ok(!d.retryOptions().includes('skill'));d.resolveFailure('decline');assert.equal(d.turnover,true);assert.equal(d.player(9).spent,2);assert.ok(d.events().some(e=>e.type==='knockdown'&&e.data.to===cell(6,8)));d.assertConsistent();});
test('Leap rejects unavailable skill and occupied or distant targets without dice',()=>{const d=fixture(()=>true);d.begin(9,'move');const n=d.events().length;assert.throws(()=>d.leap(cell(8,7)));assert.throws(()=>d.leap(cell(4,8)));assert.equal(d.events().length,n);d.finishAction();d.begin(0,'move');assert.throws(()=>d.leap(cell(10,5)));});
test('Sprint permits exactly three extra movement squares',()=>{const d=fixture((a,b,c)=>a>=2&&b>=2&&c>=2,cell(0,0));d.begin(8,'move');for(const [x,y] of [[7,7],[6,7],[5,7],[4,7],[3,7],[2,7],[1,7],[0,7],[0,8],[1,8],[2,8]])d.step(cell(x,y));assert.equal(d.player(8).spent,11);assert.throws(()=>d.step(cell(3,8)));d.finishAction();d.assertConsistent();});
