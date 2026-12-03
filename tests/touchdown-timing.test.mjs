import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
// Post-kickoff placement fixture isolates timing, not legal setup movement.
function fixture(seed,onTurnEnd){
 const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
 const moved=setup.map(side=>side.map(p=>({...p})));moved[0][8].cell=cell(24,13);
 return new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,kickoffPlacement:moved,ballCell:cell(25,13),onTurnEnd});
}
function seedFor(pred){for(let s=0;s<1000;s++)if(pred(Rng.fromSeed(s,0).die(6)))return s;throw Error('seed');}
test('own turn touchdown waits until end of action and synchronizes session callback',()=>{const scored=[];const d=fixture(seedFor(n=>n>=3),s=>{scored.push(s);return null;});d.begin(8,'move');d.step(cell(25,13));assert.deepEqual(d.ball,{kind:'held',player:8});assert.equal(d.scorer,null);assert.equal(d.closed,false);assert.throws(()=>d.step(cell(24,13)));d.finishAction();assert.equal(d.scorer,0);assert.equal(d.closed,true);assert.deepEqual(scored,[0]);assert.equal(d.events().filter(e=>e.type==='touchdown').length,1);assert.throws(()=>d.finishAction());d.assertConsistent();});
test('failed pickup in end zone cannot score before resolution',()=>{const d=fixture(seedFor(n=>n<3),()=>null);d.begin(8,'move');d.step(cell(25,13));assert.equal(d.pending.check,'pickup');assert.equal(d.scorer,null);assert.throws(()=>d.finishAction());});
