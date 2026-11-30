import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {catchThreshold} from '../dist/match/ball.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
function fixture(action,predicate){let seed=0;for(;seed<10000;seed++){const rng=Rng.fromSeed(seed,0);if(rng.die(6)>=3&&predicate(rng.die(6),rng.die(6)))break;}assert.ok(seed<10000);const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,ballCell:cell(7,7)});d.begin(8,action);d.step(cell(7,7));assert.equal(d.ball.player,8);return d;}
test('handoff and accurate pass reception bonus stacks with rain and zones',()=>{assert.equal(catchThreshold(3,0,'nice',true),3);assert.equal(catchThreshold(3,1,'rain',true),5);assert.equal(catchThreshold(3,0,'nice'),4);});
test('adjacent handoff needs only reception roll and closes activation',()=>{const d=fixture('handoff',a=>a>=3);assert.throws(()=>d.handoff(0));d.handoff(9);assert.deepEqual(d.ball,{kind:'held',player:9});assert.equal(d.activation,null);assert.equal(d.turnover,false);assert.throws(()=>d.step(cell(6,7)));d.assertConsistent();});
test('failed handoff defers turnover during pending catch',()=>{const d=fixture('handoff',a=>a===1);d.handoff(9);assert.equal(d.pending.check,'catch');assert.equal(d.turnover,false);assert.throws(()=>d.endTurn());for(let i=0;i<100&&d.pending;i++)d.resolveFailure('decline');assert.equal(d.pending,null);assert.equal(d.turnover,!(d.ball.kind==='held'&&d.player(d.ball.player).side===0));d.assertConsistent();});
test('accurate pass reaches standing teammate and ends action',()=>{const d=fixture('pass',(a,b)=>a>=3&&b>=3);d.pass(cell(8,8),[4,7,10,13],1);assert.deepEqual(d.ball,{kind:'held',player:9});assert.equal(d.turnover,false);assert.equal(d.activation,null);d.assertConsistent();});
test('fumble causes turnover even if teammate catches bounce',()=>{const d=fixture('pass',a=>a===1);d.pass(cell(8,8),[4,7,10,13],1);for(let i=0;i<100&&d.pending;i++)d.resolveFailure('decline');assert.equal(d.turnover,true);assert.ok(d.events().some(e=>e.type==='pass-roll'&&e.data.result==='fumble'));d.assertConsistent();});
