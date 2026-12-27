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
test('kickoff bonus permits team reroll availability',()=>{
 assert.equal(drive(true).tacticalView().teamRerollAvailable,true);
 assert.equal(drive(false).tacticalView().teamRerollAvailable,true);
});
test('kickoff bonus permits rerolling a failed movement check',()=>{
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
   assert.equal(d.retryOptions().includes('team'),true);
   d.resolveFailure('team');assert.equal(d.rerolls[0],1);assert.equal(d.tacticalView().teamRerollAvailable,false);
  }
  assert.ok(found,'expected a failed GFI');
 }
});
test('kickoff bonus and ordinary turns permit block rerolls',()=>{
 for(const bonus of [true,false]){
  const d=drive(bonus);
  d.begin(0,'blitz');d.step(cell(6,7));d.step(cell(7,7));d.startBlock(16);
  assert.ok(d.blockPending);
  d.rerollBlock();assert.equal(d.rerolls[0],1);assert.throws(()=>d.rerollBlock());
 }
});

import {resolveBlockA} from '../dist/ai/policy-a.js';
import {blockOutcome} from '../dist/match/block.js';
import {faceValue} from '../dist/ai/block-evaluation.js';

function adverseBlock(seed,stock=2,extra=0){
 const base=TEAMS[0];
 const team=st=>({...base,players:base.players.slice(0,2+extra).map(p=>({...p,profile:{...p.profile,st,skills:[]}}))});
 const extraSetup=Array.from({length:extra},(_,i)=>({id:i+2,cell:cell(2+i%2,4+Math.floor(i/2))}));
 const extraOpp=Array.from({length:extra},(_,i)=>({id:i+18,cell:cell(23-i%2,4+Math.floor(i/2))}));
 const d=new Drive({teams:[team(3),team(4)],first:0,seed,weather:'nice',rerolls:[stock,2],
 setup:[[{id:0,cell:cell(12,6)},{id:1,cell:cell(12,8)},...extraSetup.map((p,i)=>i===0?{...p,cell:cell(12,10)}:p)],[{id:16,cell:cell(13,6)},{id:17,cell:cell(13,8)},...extraOpp.map((p,i)=>i===0?{...p,cell:cell(13,10)}:p)]],
 kickoffPlacement:[[{id:0,cell:cell(7,7)},{id:1,cell:cell(5,10)},...extraSetup],[{id:16,cell:cell(8,7)},{id:17,cell:cell(20,12)},...extraOpp]],
 ballCell:cell(20,5)});
 d.begin(0,'block');d.startBlock(16);
 return d;
}
const late={half:1,turns:[8,7],score:[0,0]};
function losingSeed(){
 for(let seed=1;seed<=100;seed++){
  const d=adverseBlock(seed),b=d.blockPending;
  assert.equal(b.plan.chooser,1);
  if(b.faces.some(f=>blockOutcome(f,[],[]).attackerDown))return seed;
 }
 throw Error('No adverse knockdown found');
}
test('AI may reroll an adverse block and preserves opponent choice',()=>{
 const d=adverseBlock(losingSeed());
 const original=d.rerollBlock.bind(d);
 let expected;
 d.rerollBlock=()=>{original();const b=d.blockPending,v=d.tacticalView();expected=b.faces.reduce((worst,f)=>faceValue(v,0,16,f)<faceValue(v,0,16,worst)?f:worst);};
 const resolve=d.resolveBlock.bind(d);
 let selected;
 d.resolveBlock=(side,index,...args)=>{assert.equal(side,1);selected=d.blockPending.faces[index];return resolve(side,index,...args);};
 resolveBlockA(d,late,20);
 assert.equal(d.rerolls[0],1);
 assert.notEqual(expected,undefined);
 assert.equal(selected,expected);
});
test('AI cannot reroll an adverse block without stock',()=>{
 const d=adverseBlock(losingSeed(),0);
 resolveBlockA(d,late,20);
 assert.equal(d.rerolls[0],0);
 assert.equal(d.turnover,true);
});

const thirdLast={half:1,turns:[6,5],score:[0,0],turnsPerHalf:8};
test('AI spends surplus stock on an adverse block with low action value',()=>{
 const d=adverseBlock(losingSeed(),3);
 resolveBlockA(d,thirdLast,0);
 assert.equal(d.rerolls[0],2);
});
test('AI preserves scarce stock on an adverse block with low action value',()=>{
 const d=adverseBlock(losingSeed(),2);
 resolveBlockA(d,thirdLast,0);
 assert.equal(d.rerolls[0],2);
 assert.equal(d.turnover,true);
});

test('AI values remaining teammates when deciding an adverse block reroll',()=>{
 const seed=losingSeed();
 const few=adverseBlock(seed,2),many=adverseBlock(seed,2,8);
 assert.deepEqual(many.blockPending.faces,few.blockPending.faces);
 resolveBlockA(few,thirdLast,0);
 resolveBlockA(many,thirdLast,0);
 assert.equal(few.rerolls[0],2);
 assert.equal(many.rerolls[0],1);
});
