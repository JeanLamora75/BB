import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function fixture(face){let seed=0;for(;seed<1000;seed++)if(Rng.fromSeed(seed,0).block()===face)break;assert.ok(seed<1000);return new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup:[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))],ballCell:cell(7,7)});}
test('blitz costs one movement and allows continued movement after push',()=>{const d=fixture(2);d.begin(0,'blitz');d.startBlock(16,[],[]);assert.equal(d.player(0).spent,1);d.resolveBlock(0,0,[0],false);assert.equal(d.activation.action,'blitz');assert.throws(()=>d.startBlock(17));d.finishAction();assert.throws(()=>d.begin(1,'blitz'));d.assertConsistent();});
test('blitz pursuit does not cost a second movement point',()=>{const d=fixture(2);d.begin(0,'blitz');d.startBlock(16,[],[]);d.resolveBlock(0,0,[0],true);assert.equal(d.player(0).spent,1);assert.equal(d.player(0).cell,cell(13,5));d.finishAction();});
test('failed block in blitz ends activation and triggers turnover',()=>{const d=fixture(0);d.begin(0,'blitz');d.startBlock(16,[],[]);d.resolveBlock(0,0);assert.equal(d.activation,null);assert.equal(d.turnover,true);});
test('blitz may finish without a block but consumes team action',()=>{const d=fixture(2);d.begin(8,'blitz');d.step(cell(7,6));d.finishAction();assert.throws(()=>d.begin(0,'blitz'));d.endTurn();d.endTurn();d.begin(0,'blitz');});
test('illegal blitz target costs no movement',()=>{const d=fixture(2);d.begin(0,'blitz');assert.throws(()=>d.startBlock(26));assert.equal(d.player(0).spent,0);d.startBlock(16,[],[]);assert.equal(d.player(0).spent,1);});

function gfiFixture(seed,weather='nice'){
 const team={...TEAMS[0],players:TEAMS[0].players.map((p,i)=>i===0?{...p,profile:{...p.profile,ma:3}}:p)};
 return new Drive({teams:[team,TEAMS[0]],first:0,seed,weather,setup:[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))],ballCell:cell(7,7)});
}
function approach(d){
 d.begin(0,'blitz');for(const c of [cell(11,4),cell(11,3),cell(12,4)]){d.step(c);if(d.pending||d.turnover)return false;}return true;
}
function gfiCase(pred,weather='nice'){
 for(let seed=0;seed<10000;seed++){const d=gfiFixture(seed,weather);if(!approach(d))continue;d.startBlock(16,[],[]);if(pred(d))return d;}
 throw Error('No deterministic fixture');
}
test('blitz GFI success spends movement before rolling block dice',()=>{const d=gfiCase(d=>d.blockPending!==null);assert.equal(d.player(0).spent,4);const ev=d.events();assert.ok(ev.findIndex(e=>e.type==='dice-roll'&&e.data.check==='blitz-gfi')<ev.findIndex(e=>e.type==='block-roll'));});
test('blitz GFI failure knocks attacker down in place without block roll',()=>{const d=gfiCase(d=>d.pending?.check==='blitz-gfi');const at=d.player(0).cell;assert.equal(d.blockPending,null);d.resolveFailure('decline');assert.equal(d.turnover,true);assert.equal(d.activation,null);assert.notEqual(d.player(0).status,'standing');assert.ok(d.player(0).cell===null||d.player(0).cell===at);assert.equal(d.events().filter(e=>e.type==='block-roll').length,0);d.assertConsistent();});
test('blizzard requires 3+ on extra movement for block',()=>{const d=gfiCase(d=>d.pending?.check==='blitz-gfi'&&d.pending.roll===2,'blizzard');assert.equal(d.pending.required,3);assert.equal(d.blockPending,null);});
test('successful team reroll resumes blitz GFI continuation exactly once',()=>{let found=false;for(let seed=0;seed<10000;seed++){const d=gfiFixture(seed);if(!approach(d))continue;d.startBlock(16,[],[]);if(d.pending?.check!=='blitz-gfi')continue;d.resolveFailure('team');if(!d.blockPending)continue;assert.equal(d.player(0).spent,4);assert.deepEqual(d.rerolls,[2,3]);assert.equal(d.events().filter(e=>e.type==='block-roll').length,1);found=true;break;}assert.ok(found);});
