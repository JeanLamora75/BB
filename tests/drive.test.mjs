import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const cells=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function fixture(seed=1,ball=cell(7,7),w='nice'){
 return new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:w,setup:[cells.map(([x,y],id)=>({id,cell:cell(x,y)})),cells.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))],ballCell:ball});
}
function seedFor(pred){for(let s=0;s<1000;s++)if(pred(Rng.fromSeed(s,0).die(6)))return s;throw Error('seed');}
test('drive links unique player identities and reserves to board',()=>{const d=fixture();assert.equal(d.player(11).status,'reserve');assert.equal(d.player(16).side,1);assert.equal(d.occupant(cell(12,5)),0);assert.equal(d.player(0).player.id,'0:H01');d.assertConsistent();});
test('activation and invalid movement are atomic',()=>{const d=fixture();assert.throws(()=>d.begin(16,'move'));assert.throws(()=>d.begin(11,'move'));d.begin(8,'move');assert.throws(()=>d.begin(9,'move'));assert.throws(()=>d.step(cell(8,8)));assert.throws(()=>d.step(cell(4,4)));assert.equal(d.player(8).spent,0);d.step(cell(7,6));assert.equal(d.player(8).cell,cell(7,6));assert.equal(d.player(8).spent,1);d.finishAction();assert.throws(()=>d.begin(8,'move'));d.assertConsistent();});
test('activation resets only when the next team starts its turn',()=>{const d=fixture();d.begin(8,'move');assert.throws(()=>d.endTurn());d.finishAction();d.endTurn();assert.equal(d.side,1);assert.throws(()=>d.begin(8,'move'));d.endTurn();d.begin(8,'move');d.finishAction();});
test('pickup succeeds and ball follows carrier',()=>{const d=fixture(seedFor(n=>n>=3));d.begin(8,'move');d.step(cell(7,7));assert.deepEqual(d.ball,{kind:'held',player:8});d.step(cell(6,7));assert.equal(d.player(d.ball.player).cell,cell(6,7));d.finishAction();d.assertConsistent();});
test('failed pickup suspends play without pretending bounce or turnover resolved',()=>{const d=fixture(seedFor(n=>n<3));d.begin(8,'move');d.step(cell(7,7));assert.equal(d.pending.check,'pickup');assert.equal(d.player(8).cell,cell(7,7));assert.throws(()=>d.step(cell(6,7)));assert.throws(()=>d.finishAction());assert.throws(()=>d.endTurn());assert.deepEqual(d.ball,{kind:'loose',cell:cell(7,7)});});
test('failed dodge retains explicit pending destination',()=>{const d=fixture(seedFor(n=>n===1));d.begin(0,'move');d.step(cell(11,4));assert.equal(d.pending.check,'dodge');assert.equal(d.pending.destination,cell(11,4));assert.equal(d.player(0).cell,cell(12,5));assert.throws(()=>d.endTurn());});
test('no unsupported action can silently complete',()=>{const d=fixture();d.begin(0,'blitz');assert.throws(()=>d.finishAction());assert.throws(()=>d.endTurn());});
test('identical seed and actions give identical events',()=>{const run=()=>{const d=fixture(seedFor(n=>n>=3));d.begin(8,'move');d.step(cell(7,7));d.finishAction();return d.events();};assert.deepEqual(run(),run());});
