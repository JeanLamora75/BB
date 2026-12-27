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

import {recoveryPreparation} from '../dist/ai/policy-a.js';

function preparationFixture(){
 const target=cell(10,7);
 const v={side:0,bonus:false,ball:{kind:'loose',cell:target},
  match:{half:1,turns:[4,3],turnsPerHalf:8,score:[0,0],tactic:{}},
  players:[{id:0,side:0,cell:cell(7,7),status:'standing'},
   {id:1,side:0,cell:cell(8,9),status:'standing'},
   {id:16,side:1,cell:cell(11,7),status:'standing'}]};
 const prep={kind:'move',value:10,path:{player:1,destination:cell(9,8),steps:[{kind:'step',to:cell(9,8)}],spent:1,success:1,hasBall:false}};
 const pickup={kind:'move',value:50,path:{player:0,destination:target,steps:[{kind:'step',to:cell(8,7)},{kind:'step',to:cell(9,7)},{kind:'step',to:target}],spent:3,success:2/3,hasBall:true}};
 return {v,prep,pickup};
}
test('AI permits useful safe preparation before a contested pickup',()=>{
 const {v,prep,pickup}=preparationFixture();
 assert.equal(recoveryPreparation(v,prep,pickup),true);
});
test('AI does not delay a reliable pickup or a pickup below the rescue threshold',()=>{
 const {v,prep,pickup}=preparationFixture();
 for(const success of [.8,1,.49])assert.equal(recoveryPreparation(v,prep,{...pickup,path:{...pickup.path,success}}),false);
});
test('AI rejects risky preparation and preserves the recoverer',()=>{
 const {v,prep,pickup}=preparationFixture();
 for(const path of [{...prep.path,success:5/6},{...prep.path,player:0},{...prep.path,hasBall:true}])
  assert.equal(recoveryPreparation(v,{...prep,path},pickup),false);
});
test('AI rejects preparation blocking the recovery route',()=>{
 const {v,prep,pickup}=preparationFixture();
 assert.equal(recoveryPreparation(v,{...prep,path:{...prep.path,destination:cell(9,7)}},pickup),false);
});
test('AI does not delay recovery on the final turn or during a kickoff bonus',()=>{
 const {v,prep,pickup}=preparationFixture();
 assert.equal(recoveryPreparation({...v,match:{...v.match,turns:[8,7]}},prep,pickup),false);
 assert.equal(recoveryPreparation({...v,bonus:true},prep,pickup),false);
});
test('AI rejects unnecessary protection of an uncontested or already covered ball',()=>{
 const {v,prep,pickup}=preparationFixture();
 assert.equal(recoveryPreparation({...v,players:v.players.filter(p=>p.side===0)},prep,pickup),false);
 const guards=[{id:2,side:0,cell:cell(10,6),status:'standing'},{id:3,side:0,cell:cell(10,8),status:'standing'}];
 assert.equal(recoveryPreparation({...v,players:[...v.players,...guards]},prep,pickup),false);
});

import {offensivePreparation} from '../dist/ai/policy-a.js';
test('AI prefers safe offensive support before optional contact without delaying lane clearance',()=>{
 const {v,prep}=preparationFixture();
 const view={...v,match:{...v.match,tactic:{strategyId:'off_balanced',preferredFlank:null,parameters:{aggression:50,risk:50,width:50,depth:50,protection:50,passing:50,pressure:50,marking:50,tempo:50,cohesion:50}}},attackX:25,ball:{kind:'held',player:0},players:[
  {id:0,side:0,cell:cell(10,7),status:'standing',player:{profile:{ma:6}}},
  {id:1,side:0,cell:cell(7,9),status:'standing'},
  {id:2,side:0,cell:cell(4,4),status:'standing'},
  {id:16,side:1,cell:cell(5,4),status:'standing'}]};
 const contact={kind:'block',player:2,target:16,value:10};
 assert.equal(offensivePreparation(view,prep,contact),true);
 assert.equal(offensivePreparation(view,{...prep,path:{...prep.path,success:5/6}},contact),false);
 assert.equal(offensivePreparation(view,prep,{...contact,player:0}),false);
 assert.equal(offensivePreparation(view,prep,{...contact,value:20}),false);
 assert.equal(offensivePreparation({...view,match:{...view.match,turns:[8,7]}},prep,contact),false);
 const lane={...view,players:view.players.map(p=>p.id===16?{...p,cell:cell(11,7)}:p)};
 assert.equal(offensivePreparation(lane,prep,contact),false);
 const blitz={kind:'blitz',target:16,value:10,path:{...prep.path,player:2}};
 assert.equal(offensivePreparation(view,prep,blitz),false);
});

import {choosePush} from '../dist/ai/policy-a.js';
import {planPush} from '../dist/match/push.js';
test('AI chooses a legal push away from its carrier',()=>{
 const players=[
  {id:0,side:0,cell:cell(10,7),status:'standing'},
  {id:1,side:0,cell:cell(10,9),status:'standing'},
  {id:16,side:1,cell:cell(11,7),status:'standing'}];
 const v={side:0,attackX:25,bonus:false,ball:{kind:'held',player:1},players};
 const choices=choosePush(v,0,16);
 const plan=planPush(players.map(p=>({...p,standing:true})),0,16,choices,false);
 assert.equal(plan.steps[0].to,cell(12,6));
});
test('AI avoids pushing its own carrier into the crowd',()=>{
 const players=[
  {id:0,side:0,cell:cell(10,2),status:'standing'},
  {id:1,side:0,cell:cell(9,0),status:'standing'},
  {id:2,side:0,cell:cell(10,0),status:'standing'},
  {id:3,side:0,cell:cell(11,0),status:'standing'},
  {id:16,side:1,cell:cell(10,1),status:'standing'}];
 const v={side:0,attackX:25,bonus:false,ball:{kind:'held',player:1},players};
 const choices=choosePush(v,0,16);
 const plan=planPush(players.map(p=>({...p,standing:true})),0,16,choices,false);
 assert.ok(!plan.steps.some(p=>p.id===1&&p.to===null));
});

import {carrierSafety} from '../dist/ai/offense.js';
import {forwardLane} from '../dist/ai/evaluation.js';
function cageView(){
 const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{ma:6,skills:[]}}});
 return {side:0,attackX:25,bonus:false,match:{half:1,turns:[4,3],turnsPerHalf:8,score:[0,0],tactic:{strategyId:'off_balanced',parameters:{cohesion:50}}},players:[unit(0,0,10,7),unit(1,0,9,6),unit(2,0,11,6),unit(16,1,14,7)]};
}
test('AI values balanced cage protection under pressure',()=>{
 const v=cageView(),carrier=v.players[0];
 const balanced={...v,players:v.players.map(p=>p.id===2?{...p,cell:cell(11,8)}:p)};
 assert.ok(carrierSafety(balanced,carrier,carrier.cell)>carrierSafety(v,carrier,carrier.cell));
});
// D08.6 continuation bonus temporarily neutralized in bb14e4a; re-enable with feature.
test.skip('AI values a safe continuation beyond the first forward square',()=>{
 const v=cageView();
 const open={...v,players:[v.players[0]]};
 const blocked={...open,players:[...open.players,...[5,6,7,8,9].map((y,i)=>({...v.players[1],id:i+1,cell:cell(12,y)}))]};
 assert.ok(forwardLane(open,0,cell(10,7))>forwardLane(blocked,0,cell(10,7)));
});

import {coordinatedAdvance} from '../dist/ai/policy-a.js';
import {SearchBudget} from '../dist/ai/paths.js';
function coordinationFixture(){
 const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{ma:6,skills:[]}}});
 const parameters=Object.fromEntries(['aggression','risk','width','depth','protection','passing','pressure','marking','tempo','cohesion'].map(k=>[k,50]));
 const v={side:0,attackX:25,bonus:false,blocked:false,turnover:false,activation:null,ball:{kind:'held',player:0},used:[],
 match:{half:1,turns:[4,3],turnsPerHalf:8,score:[0,0],tactic:{strategyId:'off_balanced',preferredFlank:null,parameters}},
 players:[unit(0,0,10,7),unit(1,0,12,9),unit(16,1,16,7)]};
 const move=(player,x,y,value)=>({kind:'move',value,path:{player,destination:cell(x,y),steps:[{kind:'step',to:cell(x,y)}],spent:1,success:1,hasBall:player===0}});
 return {v,route:move(0,11,7,-1),support:move(1,12,8,-1)};
}
test('coordinated advance selects a useful certain support without mutating the view',()=>{
 const {v,route,support}=coordinationFixture(),before=JSON.stringify(v),budget=new SearchBudget(24);
 assert.equal(coordinatedAdvance(v,[route,support],budget),support);
 assert.equal(JSON.stringify(v),before);
 assert.equal(budget.used,1);
});
test('coordinated advance rejects risky or obstructing support',()=>{
 const {v,route,support}=coordinationFixture();
 for(const path of [{...support.path,success:5/6},{...support.path,destination:route.path.destination,steps:route.path.steps}]){
  assert.equal(coordinatedAdvance(v,[route,{...support,path}],new SearchBudget(24)),null);
 }
});
test('coordinated advance respects budget and carrier eligibility',()=>{
 const {v,route,support}=coordinationFixture(),budget=new SearchBudget(0);
 assert.equal(coordinatedAdvance(v,[route,support],budget),null);
 assert.equal(budget.used,0);
 const activated={...v,players:v.players.map(p=>p.id===0?{...p,activated:true}:p)};
 assert.equal(coordinatedAdvance(activated,[route,support],new SearchBudget(24)),null);
 assert.equal(coordinatedAdvance({...v,bonus:true},[route,support],new SearchBudget(24)),null);
});
