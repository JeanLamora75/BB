import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=(extra={})=>new Drive({teams:[team(0),team(1)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],kickoffPlacement:[placements([0,1,2],[[5,7],[5,9],[10,7]]),placements([16,17,18],[[14,6],[14,7],[14,8]])],ballCell:cell(7,7),rerolls:[2,1],bribes:[1,0],...extra});
test('settled fork preserves regulatory view and isolates mutations and callbacks',()=>{
 let turns=0,observations=0;
 const d=drive({onTurnEnd:()=>{turns++;return 1},observe:()=>{observations++}});
 const before=JSON.stringify(d.replayView()),events=JSON.stringify(d.events()),count=observations;
 const a=d.forkForProjection(42),b=d.forkForProjection(42);
 assert.deepEqual(a.replayView(),d.replayView());
 assert.notEqual(a.player(0).player,d.player(0).player);
 a.begin(0,'move');a.step(cell(6,7));a.finishAction();a.endTurn();
 assert.equal(a.side,1);assert.equal(turns,0);assert.equal(observations,count);
 assert.equal(JSON.stringify(d.replayView()),before);assert.equal(JSON.stringify(d.events()),events);
 assert.equal(JSON.stringify(b.replayView()),before);
 a.assertConsistent();b.assertConsistent();d.assertConsistent();
});
test('fork retains consumed collective action and rejects open activation',()=>{
 const d=drive();d.begin(0,'blitz');
 assert.throws(()=>d.forkForProjection(1));
 d.finishAction();const f=d.forkForProjection(1);
 assert.deepEqual(f.tacticalView().used,['blitz']);assert.equal(f.player(0).activated,true);
 assert.throws(()=>f.begin(1,'blitz'));
});
test('projection seed does not consume live random stream',()=>{
 const a=drive(),b=drive();
 a.forkForProjection(77);a.forkForProjection(99);
 for(const d of [a,b]){d.begin(0,'move');d.step(cell(6,7));d.step(cell(7,7));}
 assert.deepEqual(a.replayView(),b.replayView());assert.deepEqual(a.events(),b.events());
});
