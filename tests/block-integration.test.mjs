import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function fixture(face,ballCell=cell(7,7)){let seed=0;for(;seed<1000;seed++)if(Rng.fromSeed(seed,0).block()===face)break;assert.ok(seed<1000);return new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup:[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))],ballCell});}
test('block roll cannot be bypassed; skull knocks attacker down',()=>{const d=fixture(0);d.begin(0,'block');d.startBlock(16,[],[]);assert.deepEqual(d.blockPending.faces,[0]);assert.throws(()=>d.endTurn());assert.throws(()=>d.resolveBlock(1,0));d.resolveBlock(0,0);assert.notEqual(d.player(0).status,'standing');assert.equal(d.turnover,true);assert.equal(d.activation,null);d.assertConsistent();});
test('both down resolves both armor rolls',()=>{const d=fixture(1);d.begin(0,'block');d.startBlock(16,[],[]);d.resolveBlock(0,0);assert.equal(d.events().filter(e=>e.type==='armor').length,2);assert.equal(d.turnover,true);d.assertConsistent();});
test('push and follow mutate board without extra movement or armor',()=>{const d=fixture(2);d.begin(0,'block');d.startBlock(16,[],[]);d.resolveBlock(0,0,[0],true);assert.equal(d.player(16).cell,cell(14,4));assert.equal(d.player(0).cell,cell(13,5));assert.equal(d.player(0).spent,0);assert.equal(d.turnover,false);d.assertConsistent();});
test('invalid push preserves rolled dice and board',()=>{const d=fixture(4);d.begin(0,'block');d.startBlock(16,[],[]);assert.throws(()=>d.resolveBlock(0,0,[99]));assert.deepEqual(d.blockPending.faces,[4]);assert.equal(d.player(16).cell,cell(13,5));d.resolveBlock(0,0,[0]);assert.notEqual(d.player(16).status,'standing');d.assertConsistent();});
test('block reroll consumes team counter and cannot repeat',()=>{const d=fixture(0);d.begin(0,'block');d.startBlock(16,[],[]);d.rerollBlock();assert.deepEqual(d.rerolls,[2,3]);assert.throws(()=>d.rerollBlock());});

test('push onto loose ball causes bounce rather than rejecting legal push',()=>{const d=fixture(2,cell(14,4));d.begin(0,'block');d.startBlock(16,[],[]);d.resolveBlock(0,0,[0]);assert.equal(d.player(16).cell,cell(14,4));assert.ok(d.events().some(e=>e.type==='bounce-roll'&&e.data.from===cell(14,4)));d.assertConsistent();});

test('dynamic chain displaces secondary player before defender and pursuit before armor',()=>{
 const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
 const moved=setup.map(side=>side.map(p=>({...p})));
 moved[1][3].cell=cell(14,4);moved[1][4].cell=cell(14,5);moved[1][5].cell=cell(14,6);
 let seed=0;while(Rng.fromSeed(seed,0).block()!==4)seed++;
 const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,kickoffPlacement:moved,ballCell:cell(7,7)});
 d.begin(0,'block');d.startBlock(16,[],[]);d.resolveBlock(0,0,[1,0],true);
 const e=d.events(),pushes=e.filter(x=>x.type==='push');assert.equal(pushes.length,2);assert.equal(pushes[0].data.player,20);assert.equal(pushes[1].data.player,16);
 assert.equal(d.player(16).cell===null||d.player(16).cell===cell(14,5),true);
 assert.equal(d.player(0).cell,cell(13,5));
 assert.ok(e.findIndex(x=>x.type==='follow')<e.findIndex(x=>x.type==='armor'));d.assertConsistent();
});
