import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';

function drive(bonus,seed=42){
 const base=TEAMS[0];
 const team={...base,players:base.players.slice(0,2).map(p=>({...p,profile:{...p.profile,ma:6,skills:[]}}))};
 return new Drive({teams:[team,team],first:0,seed,weather:'nice',rerolls:[2,2],
 setup:[[{id:0,cell:cell(12,6)},{id:1,cell:cell(12,8)}],[{id:16,cell:cell(13,6)},{id:17,cell:cell(13,8)}]],
 kickoffPlacement:[[{id:0,cell:cell(5,7)},{id:1,cell:cell(5,10)}],[{id:16,cell:cell(8,7)},{id:17,cell:cell(20,12)}]],
 ballCell:cell(20,5),...(bonus?{bonusReceiver:1,onBonusEnd:()=>0}:{})});
}
test('kickoff bonus forbids team reroll availability',()=>{
 assert.equal(drive(true).tacticalView().teamRerollAvailable,false);
 assert.equal(drive(false).tacticalView().teamRerollAvailable,true);
});
test('kickoff bonus forbids rerolling a failed movement check',()=>{
 for(const bonus of [true,false]){
  let found=false;
  for(let seed=1;seed<=100&&!found;seed++){
   const d=drive(bonus,seed);
   d.begin(0,'move');
   for(let x=4;x>=0;x--)d.step(cell(x,7));
   d.step(cell(0,8));
   d.step(cell(0,9));
   if(!d.pending)continue;
   found=true;
   assert.equal(d.retryOptions().includes('team'),!bonus);
   if(bonus){assert.throws(()=>d.resolveFailure('team'));assert.equal(d.rerolls[0],2);}
   else{d.resolveFailure('team');assert.equal(d.rerolls[0],1);assert.equal(d.tacticalView().teamRerollAvailable,false);}
  }
  assert.ok(found,'expected a failed GFI');
 }
});
test('kickoff bonus forbids block rerolls but ordinary turns permit them',()=>{
 for(const bonus of [true,false]){
  const d=drive(bonus);
  d.begin(0,'blitz');d.step(cell(6,7));d.step(cell(7,7));d.startBlock(16);
  assert.ok(d.blockPending);
  if(bonus){assert.throws(()=>d.rerollBlock());assert.equal(d.rerolls[0],2);}
  else{d.rerollBlock();assert.equal(d.rerolls[0],1);assert.throws(()=>d.rerollBlock());}
 }
});
