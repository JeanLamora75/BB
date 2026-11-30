import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
function seedFor(pred){for(let s=0;s<10000;s++){const r=Rng.fromSeed(s,0);if(pred(r.die(6),r.die(6)))return s;}throw Error('seed');}
function fixture(seed,id=8){const moved=setup.map(side=>side.map(p=>({...p})));if(id!==8){moved[0][8].cell=moved[0][id].cell;moved[0][id].cell=cell(8,7);}return new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,kickoffPlacement:moved,ballCell:cell(7,7),reviewSuccessfulRolls:true});}
test('successful pickup can be accepted without spending a reroll',()=>{const d=fixture(seedFor(a=>a>=3));d.begin(8,'move');d.step(cell(7,7));assert.equal(d.pending.check,'pickup');assert.equal(d.ball.kind,'loose');assert.throws(()=>d.finishAction());d.resolveFailure('decline');assert.deepEqual(d.ball,{kind:'held',player:8});assert.deepEqual(d.rerolls,[3,3]);d.finishAction();d.assertConsistent();});
test('reroll of successful pickup replaces initial result even on failure',()=>{const d=fixture(seedFor((a,b)=>a>=3&&b===1));d.begin(8,'move');d.step(cell(7,7));d.resolveFailure('team');assert.equal(d.turnover,true);assert.deepEqual(d.rerolls,[2,3]);assert.ok(d.ball.kind!=='held'||d.ball.player!==8);assert.ok(d.events().some(e=>e.type==='dice-reroll'&&e.data.roll===1));});
test('Sure Hands rerolls failed pickup without spending team resource',()=>{const d=fixture(seedFor((a,b)=>a===1&&b>=3),6);d.begin(6,'move');d.step(cell(7,7));assert.ok(d.retryOptions().includes('skill'));d.resolveFailure('skill');assert.deepEqual(d.ball,{kind:'held',player:6});assert.deepEqual(d.rerolls,[3,3]);assert.equal(d.pending,null);d.finishAction();});
test('Sure Hands failed reroll cannot be rerolled by team on same check',()=>{const d=fixture(seedFor((a,b)=>a===1&&b===1),6);d.begin(6,'move');d.step(cell(7,7));d.resolveFailure('skill');assert.equal(d.turnover,true);assert.deepEqual(d.rerolls,[3,3]);assert.ok(d.pending?.check!=='pickup');});

test('successful pickup permits team reroll but not Sure Hands',()=>{const d=fixture(seedFor(a=>a>=3),6);d.begin(6,'move');d.step(cell(7,7));assert.deepEqual(d.retryOptions(),['decline','team']);assert.throws(()=>d.resolveFailure('skill'));d.resolveFailure('decline');assert.deepEqual(d.ball,{kind:'held',player:6});d.finishAction();});
