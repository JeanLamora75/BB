import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cell,SKILLS,TEAMS} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {candidates,chooseA,playTurn,settleDice} from '../dist/ai/policy-a.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {Drive} from '../dist/match/drive.js';
import {receivingPosition} from '../dist/ai/offense.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const context=id=>({half:1,turns:[1,0],score:[0,0],tactic:createTacticalContext(catalog.tactics.find(t=>t.id===id))});
const unit=(id,x,y,skills=[],ag=4)=>({id,side:id<16?0:1,cell:cell(x,y),status:'standing',spent:0,activated:false,dodgeUsed:false,leapUsed:false,player:{id:String(id),profile:{ma:6,st:3,ag,av:8,skills}}});
const view=(id='off_spread',skills=[],enemies=[])=>({side:0,attackX:25,weather:'nice',ball:{kind:'held',player:0},players:[unit(0,12,7,skills),unit(1,25,7,[SKILLS.Catch]),...enemies],activation:null,used:['blitz','foul'],bonus:false,bonusEligible:[],blocked:false,turnover:false,match:context(id)});
const direct=v=>candidates(v,new SearchBudget(250)).find(d=>d.kind==='pass'&&d.target===1);
test('scoring transfer is preferred to ordinary movement',()=>{
 const v=view();
 const selected=chooseA(v,new SearchBudget(250));
 assert.ok(['pass','move-pass'].includes(selected.kind));
 assert.equal(selected.target,1);
});
test('Pass skill improves the same scoring transfer',()=>{
 assert.ok(direct(view('off_spread',[SKILLS.Pass])).value>direct(view()).value);
});
test('interception threat reduces the value of the same transfer',()=>{
 assert.ok(direct(view('off_spread',[],[unit(16,18,7)])).value<direct(view()).value);
});
test('spread values a forward non-scoring pass more than axial',()=>{
 const make=id=>{const v=view(id);v.players[1]=unit(1,18,7);return v;};
 assert.ok(direct(make('off_spread')).value>direct(make('off_axial')).value);
});
test('compound pass candidates are deterministic and budget bounded',()=>{
 const v=view();v.players[1]=unit(1,24,7);
 const a=new SearchBudget(250),b=new SearchBudget(250);
 const first=candidates(v,a),second=candidates(v,b);
 assert.deepEqual(first,second);
 assert.ok(first.some(d=>d.kind==='move-pass'));
 assert.equal(a.used,b.used);assert.ok(a.used<=250);
});
test('compound pass executes through the real drive',()=>{
 const team={...TEAMS[0],players:TEAMS[0].players.slice(0,2)};
 const setup=[[{id:0,cell:cell(12,6)},{id:1,cell:cell(12,8)}],[{id:16,cell:cell(13,6)},{id:17,cell:cell(13,8)}]];
 const positions=[[{id:0,cell:cell(10,7)},{id:1,cell:cell(15,7)}],[{id:16,cell:cell(20,2)},{id:17,cell:cell(20,12)}]];
 const d=new Drive({teams:[team,team],first:0,seed:42,weather:'nice',setup,kickoffPlacement:positions,ballCell:cell(10,7),kickoffLanding:{receiver:0,cell:cell(10,7)},onBonusEnd:()=>0});
 settleDice(d);
 assert.equal(d.tacticalView().ball.kind,'held');
 let chosen=false;
 playTurn(d,new SearchBudget(250),250,()=>{
  if(chosen)return {kind:'end',value:0};
  chosen=true;
  return {kind:'move-pass',path:{player:0,destination:cell(11,7),steps:[{kind:'step',to:cell(11,7)}],spent:1,success:1,hasBall:true},target:1,value:100};
 },undefined,context('off_spread'));
 assert.ok(chosen);
 assert.ok(d.events().some(e=>e.type==='pass-declared'||e.kind==='pass-declared'));
 d.assertConsistent();
});

test('unreachable scoring receiver does not consume transfer exploration budget',()=>{
 const v=view();v.players[0]=unit(0,0,7);v.players[1]=unit(1,25,7);
 const b=new SearchBudget(250),choices=candidates(v,b);
 assert.ok(!choices.some(d=>['pass','move-pass','handoff'].includes(d.kind)&&d.target===1));
 assert.ok(b.used<=250);
});
test('used pass and handoff exclude all transfer candidates',()=>{
 const v=view();v.players[1]=unit(1,13,7);v.used.push('pass','handoff');
 assert.ok(!candidates(v,new SearchBudget(250)).some(d=>['pass','move-pass','handoff'].includes(d.kind)));
});
test('blizzard excludes direct long passes while preserving adjacent handoffs',()=>{
 const v=view();v.weather='blizzard';v.players.push(unit(2,13,7));
 const choices=candidates(v,new SearchBudget(250));
 assert.ok(!choices.some(d=>d.kind==='pass'&&d.target===1));
 assert.ok(choices.some(d=>d.kind==='handoff'&&d.target===2));
});
test('scoring receiver remains preferred with multiple eligible targets',()=>{
 const v=view();v.players.splice(1,0,unit(2,13,7),unit(3,14,8));
 const b=new SearchBudget(250),choices=candidates(v,b);
 assert.ok(['pass','move-pass'].includes(choices[0].kind));
 assert.equal(choices[0].target,1);
 assert.ok(b.used<=250);
 assert.deepEqual(choices,candidates(v,new SearchBudget(250)));
});

test('open end-zone reception is valued above a nearby non-scoring reception',()=>{
 const v=view(),receiver=v.players[1],carrier=v.players[0];
 assert.ok(receivingPosition(v,receiver,carrier,cell(25,7))>receivingPosition(v,receiver,carrier,cell(24,7)));
});
test('receiver preparation is disabled after carrier activation or exhausted transfers',()=>{
 const v=view(),receiver=v.players[1],carrier=v.players[0];
 carrier.activated=true;
 assert.equal(receivingPosition(v,receiver,carrier,cell(25,7)),0);
 carrier.activated=false;v.used.push('pass','handoff');
 assert.equal(receivingPosition(v,receiver,carrier,cell(25,7)),0);
});
test('activated end-zone receiver remains eligible for a scoring pass',()=>{
 const v=view();v.players[0]=unit(0,20,7);v.players[1].activated=true;
 assert.ok(direct(v));
 v.players[1].activated=false;
 assert.ok(direct(v));
});
test('receiver preparation exploration remains deterministic and bounded',()=>{
 const v=view();v.players.push(unit(2,17,5,[SKILLS.Catch]),unit(3,19,9),unit(16,18,8));
 const a=new SearchBudget(250),b=new SearchBudget(250);
 assert.deepEqual(candidates(v,a),candidates(v,b));
 assert.equal(a.used,b.used);assert.ok(a.used<=250);
});
