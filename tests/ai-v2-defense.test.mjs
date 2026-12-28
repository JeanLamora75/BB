import test from 'node:test';
import assert from 'node:assert/strict';
import { cell } from '../dist/index.js';
import { analyzeThreat } from '../dist/ai/v2/defense.js';
const view=(x,attackX=25)=>({side:0,attackX,bonus:false,ball:{kind:'held',player:16},
 players:[{id:16,side:1,cell:cell(x,7),status:'standing',player:{profile:{ma:6,ag:3,st:3,skills:[]}}}],
 match:{half:1,turns:[7,6],score:[0,0],turnsPerHalf:8}});
test('V2 identifies optimistic immediate scoring threat in both directions',()=>{
 for(const v of [view(5),view(20,0)]){const t=analyzeThreat(v);assert.equal(t.distance,5);assert.equal(t.urgency,'immediate');assert.equal(t.opponentTurnsRemaining,2);}
});
test('V2 distinguishes distant threat and exhausted opponent turns',()=>{
 const v=view(20);assert.equal(analyzeThreat(v).urgency,'beyond-horizon');
 v.match.turns=[8,8];assert.equal(analyzeThreat(v).urgency,'beyond-horizon');
});
test('V2 identifies covered forward squares and adjacent defenders',()=>{
 const v=view(5);v.players.push({id:0,side:0,cell:cell(4,7),status:'standing'});
 const t=analyzeThreat(v);assert.deepEqual(t.adjacentDefenders,[0]);assert.equal(t.uncoveredForwardCells.length,0);
});
test('V2 does not invent an enemy carrier',()=>{
 assert.equal(analyzeThreat({...view(5),ball:{kind:'loose',cell:cell(5,7)}}),null);
});

import { chooseDefense } from '../dist/ai/v2/defense.js';
import { SearchBudget } from '../dist/ai/paths.js';
import { executeOffensiveMove } from '../dist/ai/v2/executor.js';
test('V2 defense respects zero budget',()=>{
 const v={...view(5),blocked:false,turnover:false,activation:null};
 v.players.push({id:0,side:0,cell:cell(10,7),status:'standing',activated:false});
 assert.deepEqual(chooseDefense(v,new SearchBudget(0)),{kind:'end',reason:'budget-exhausted'});
});
test('V2 defensive movement preserves enemy possession',()=>{
 const p={id:0,side:0,cell:cell(8,7),status:'standing',activated:false,spent:0,player:{profile:{ma:6,skills:[]}}};
 const v={...view(5),players:[...view(5).players,p],blocked:false,turnover:false,activation:null};
 const d={side:0,bonusActive:false,closed:false,scorer:null,turnover:false,pending:null,activation:null,
  tacticalView(){return {...v,activation:this.activation};},player:()=>p,occupant:()=>-1,
  begin(id,action){this.activation={id,action};p.activated=true;},step(to){p.cell=to;p.spent++;},
  finishAction(){this.activation=null;},assertConsistent(){}};
 const to=cell(7,7);
 const result=executeOffensiveMove(d,{kind:'move',intention:'PRESSURE_CARRIER',gain:1,
  path:{player:0,destination:to,steps:[{kind:'step',to}],spent:1,success:1,hasBall:false}});
 assert.equal(result.reason,'completed');assert.equal(p.cell,to);assert.equal(d.activation,null);
});

import {carrierBlockOdds} from '../dist/ai/v2/defense.js';
test('V2 legal assist improves carrier block odds',()=>{
 const v=view(5);
 const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',player:{profile:{ma:6,st:3,skills:[]}}});
 const attacker=unit(0,0,4,7),carrier=unit(16,1,5,7),helper=unit(1,0,6,6);
 v.players=[attacker,carrier];
 const before=carrierBlockOdds(v,attacker,carrier);
 const after=carrierBlockOdds({...v,players:[...v.players,helper]},attacker,carrier);
 assert.ok(after.success>before.success);
 assert.ok(after.turnover<before.turnover);
});

test('V2 blitz reserves movement for block and respects consumed action',()=>{
 const v={...view(5),blocked:false,turnover:false,activation:null,used:[],weather:'nice'};
 v.players[0].player.profile.st=3;
 v.players.push({id:0,side:0,cell:cell(7,7),status:'standing',activated:false,player:{profile:{ma:6,ag:3,st:5,skills:[]}}});
 const decision=chooseDefense(v,new SearchBudget(1000));
 assert.equal(decision.kind,'blitz');
 assert.ok(decision.path.spent<v.players[1].player.profile.ma);
 assert.notEqual(chooseDefense({...v,used:['blitz']},new SearchBudget(1000)).kind,'blitz');
});

import { canAffectLocalDefense } from '../dist/ai/v2/defense.js';
test('V2 local defense excludes only geometrically unreachable actors',()=>{
 const relevant=new Set([cell(4,7)]);
 const p={cell:cell(16,7),player:{profile:{ma:6}}};
 assert.equal(canAffectLocalDefense(p,relevant),true);
 assert.equal(canAffectLocalDefense({...p,cell:cell(17,7)},relevant),false);
 assert.equal(canAffectLocalDefense({...p,cell:cell(4,7)},relevant),true);
});
test('V2 remote defender consumes only map evaluation when outside all targets',()=>{
 const v={...view(5),blocked:false,turnover:false,activation:null,used:[],weather:'nice'};
 v.players.push({id:0,side:0,cell:cell(24,7),status:'standing',activated:false,player:{profile:{ma:4,ag:3,st:3,skills:[]}}});
 const budget=new SearchBudget(250);
 assert.deepEqual(chooseDefense(v,budget),{kind:'end',reason:'no-useful-action'});
 assert.equal(budget.used,1);
});

import {analyzeGlobalThreat} from '../dist/ai/v2/defense.js';
test('V2 global threat map identifies advanced receivers and distant coverage symmetrically',()=>{
 for(const attackX of [25,0]){
  const x=n=>attackX===25?n:25-n;
  const v=view(x(12),attackX);
  v.players.push({...v.players[0],id:17,cell:cell(x(5),7)}, {...v.players[0],id:18,cell:cell(x(4),9),status:'prone'}, {id:0,side:0,cell:cell(x(6),7),status:'standing'});
  const m=analyzeGlobalThreat(v);
  assert.deepEqual(m.receivers.map(r=>r.player),[17]);
  assert.equal(m.receivers[0].advanced,true);assert.equal(m.receivers[0].scoringReach,true);assert.equal(m.receivers[0].marked,true);
  assert.ok(m.lanes.some(l=>l.cell===cell(x(6),7)&&l.occupiedByDefender));
  assert.ok(m.lanes.some(l=>l.cell===cell(x(5),7)&&l.coverage>0&&l.occupiedByOpponent));
  assert.deepEqual(analyzeGlobalThreat(v),m);
 }
});
test('V2 global threat map requires enemy possession',()=>{
 assert.equal(analyzeGlobalThreat({...view(12),ball:{kind:'loose',cell:cell(12,7)}}),null);
});

test('V2 can build a screen beyond immediate carrier contact',()=>{
 const v={...view(12),blocked:false,turnover:false,activation:null,used:['blitz'],weather:'nice'};
 v.players.push({id:0,side:0,cell:cell(2,7),status:'standing',activated:false,player:{profile:{ma:2,ag:3,st:3,skills:[]}}});
 const budget=new SearchBudget(1000),d=chooseDefense(v,budget);
 assert.equal(d.kind,'move');assert.equal(d.intention,'BUILD_SCREEN');assert.equal(d.path.success,1);assert.ok(d.gain>0);assert.ok(budget.used<=1000);
 assert.deepEqual(chooseDefense(v,new SearchBudget(1000)),d);
});

test('V2 marks a distant scoring receiver without carrier contact',()=>{
 const v={...view(20),blocked:false,turnover:false,activation:null,used:['blitz'],weather:'nice'};
 v.players.push({...v.players[0],id:17,cell:cell(4,7)}, {id:0,side:0,cell:cell(2,7),status:'standing',activated:false,player:{profile:{ma:1,ag:3,st:3,skills:[]}}});
 const budget=new SearchBudget(1000),d=chooseDefense(v,budget);
 assert.equal(d.kind,'move');assert.equal(d.intention,'MARK_RECEIVER');assert.equal(d.path.success,1);assert.ok(d.gain>0);assert.ok(budget.used<=1000);
});

import {prioritizeDefense} from '../dist/ai/v2/defense.js';
test('V2 defensive arbitration protects a late lead but attacks imminent carrier threats',()=>{
 const attack={kind:'block',intention:'ATTACK_CARRIER',player:0,target:16,success:0.75,turnover:1/9};
 const screen={kind:'move',intention:'BUILD_SCREEN',gain:3,path:{player:1,destination:cell(4,7),steps:[{kind:'step',to:cell(4,7)}],spent:1,success:1,hasBall:false}};
 assert.equal(prioritizeDefense(false,true,attack,undefined,undefined,screen,undefined),screen);
 assert.equal(prioritizeDefense(true,true,attack,undefined,undefined,screen,undefined),attack);
 assert.equal(prioritizeDefense(false,false,attack,undefined,undefined,screen,undefined),attack);
 const safe={...attack,turnover:0};assert.equal(prioritizeDefense(false,true,safe,undefined,undefined,screen,undefined),safe);
});
test('V2 defensive arbitration prefers certain coverage to risky local movement',()=>{
 const path={player:0,destination:cell(4,7),steps:[{kind:'step',to:cell(4,7)}],spent:1,success:0.75,hasBall:false};
 const local={kind:'move',intention:'CONTAIN_ADVANCE',gain:3,path};
 const mark={kind:'move',intention:'MARK_RECEIVER',gain:2,path:{...path,success:1}};
 assert.equal(prioritizeDefense(false,false,undefined,local,mark,undefined,undefined),mark);
});

import {interceptionCandidates,HISTORICAL_PASS_CHART} from '../dist/match/pass.js';
test('V2 covers a pass line without requiring receiver contact',()=>{
 const v={...view(14),blocked:false,turnover:false,activation:null,used:['blitz'],weather:'nice'};
 v.players.push({...v.players[0],id:17,cell:cell(5,7)}, {id:0,side:0,cell:cell(9,10),status:'standing',activated:false,player:{profile:{ma:2,ag:3,st:3,skills:[]}}});
 // Isolate interception: MA 2 cannot reach carrier coverage or receiver contact.
 const candidates=players=>interceptionCandidates(cell(14,7),cell(5,7),1,players.map(p=>({id:p.id,side:p.side,cell:p.cell,tackle:p.status==='standing'})),HISTORICAL_PASS_CHART.interceptionWidth);
 assert.deepEqual(candidates(v.players),[]);
 const budget=new SearchBudget(3000),d=chooseDefense(v,budget);
 assert.equal(d.kind,'move');assert.equal(d.intention,'COVER_PASS');assert.equal(d.path.success,1);
 assert.deepEqual(candidates(v.players.map(p=>p.id===0?{...p,cell:d.path.destination}:p)),[0]);
 assert.ok(budget.used<=3000);
});

import {defensiveLaneWeight,tacticalDefenseOrder} from '../dist/ai/v2/defense.js';
import {readFileSync} from 'node:fs';
const defensiveCatalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8')).tactics;
const withDefense=(id)=>({...view(16),v2Tactic:defensiveCatalog.find(t=>t.id===id)});
test('V2 defensive catalogue differentiates width, depth and intention',()=>{
 const wall=withDefense('def_wall'),boat=withDefense('def_boat'),deep=withDefense('def_deep');
 assert.ok(defensiveLaneWeight(wall,cell(8,1),8,16)>defensiveLaneWeight(wall,cell(8,7),8,16));
 assert.ok(defensiveLaneWeight(boat,cell(8,1),8,16)<defensiveLaneWeight(boat,cell(8,7),8,16));
 assert.ok(defensiveLaneWeight(deep,cell(8,7),8,16)>defensiveLaneWeight(wall,cell(8,7),8,16));
 assert.equal(defensiveLaneWeight(wall,cell(8,1),8,16),defensiveLaneWeight({...wall,attackX:0},cell(17,13),8,16));
 assert.deepEqual(['def_wall','def_boat','def_anchor','def_chevron','def_deep'].map(id=>tacticalDefenseOrder(withDefense(id))),['screen','pressure','receiver','screen','screen']);
 assert.equal(tacticalDefenseOrder(withDefense('off_axial')),null);
 assert.equal(defensiveLaneWeight(view(16),cell(8,7),8,16),2);
});

import {chooseAttritionBlock} from '../dist/ai/v2/complementary.js';
test('V2 complementary contact block targets a non-carrier within budget',()=>{
 const unit=(id,side,x,y,st)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{ma:6,st,skills:[]}}});
 const v={...view(20),blocked:false,turnover:false,activation:null,players:[unit(16,1,20,7,3),unit(17,1,5,7,3),unit(0,0,4,7,5)]};
 const budget=new SearchBudget(1),d=chooseAttritionBlock(v,budget);
 assert.equal(d?.intention,'ATTRITION_BLOCK');assert.equal(d?.target,17);assert.equal(d?.player,0);
 assert.ok(d.turnover<=1/9+1e-9);assert.equal(budget.used,1);
 assert.equal(chooseAttritionBlock(v,new SearchBudget(0)),undefined);
 assert.equal(chooseAttritionBlock({...v,ball:{kind:'held',player:0}},new SearchBudget(10)),undefined);
 v.players[2].activated=true;
 assert.equal(chooseAttritionBlock(v,new SearchBudget(10)),undefined);
 v.players[2].activated=false;v.players[2].player.profile.st=2;
 assert.equal(chooseAttritionBlock(v,new SearchBudget(10)),undefined);
});

import {chooseReposition} from '../dist/ai/v2/complementary.js';
test('V2 complementary movement stands up or safely approaches play',()=>{
 const p={id:0,side:0,cell:cell(2,7),status:'prone',activated:false,player:{profile:{ma:6,ag:3,st:3,skills:[]}}};
 const v={...view(20),blocked:false,turnover:false,activation:null,players:[...view(20).players,p]};
 const stand=chooseReposition(v,new SearchBudget(1));
 assert.equal(stand?.intention,'STAND_UP');assert.deepEqual(stand.path.steps,[{kind:'stand'}]);
 p.status='standing';
 const move=chooseReposition(v,new SearchBudget(20));
 assert.equal(move?.intention,'REPOSITION');assert.equal(move.path.success,1);assert.equal(move.path.steps.length,1);
 assert.equal(chooseReposition(v,new SearchBudget(0)),undefined);
 p.cell=cell(19,7);
 assert.equal(chooseReposition(v,new SearchBudget(20)),undefined);
 p.cell=cell(2,7);p.activated=true;
 assert.equal(chooseReposition(v,new SearchBudget(20)),undefined);
});

import {tacticalRole,tacticalFit} from '../dist/ai/v2/player-fit.js';
test('V2 maps catalogue roles and retains neutral fallback',()=>{
 const unit=(role,ma=6,st=3,ag=3)=>({player:{profile:{role,ma,st,ag,skills:[]}}});
 for(const [role,expected] of [['catcher','receiver'],['thrower','thrower'],['black-orc','blocker'],['blocker','blocker'],['wardancer','blitzer'],['troll-slayer','blitzer'],['blitzer','blitzer'],['runner','runner'],['lineman','support'],['unknown','support']])
  assert.equal(tacticalRole(unit(role)),expected);
 assert.ok(tacticalFit(unit('catcher',8)).receiving>tacticalFit(unit('lineman')).receiving);
 assert.ok(tacticalFit(unit('blocker',4,4)).blocking>tacticalFit(unit('lineman')).blocking);
});

test('V2 receiver can move away from own carrier into a forward open lane',()=>{
 const unit=(id,side,x,y,role)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{role,ma:6,ag:3,st:3,skills:[]}}});
 for(const attackX of [25,0]){
  const x=n=>attackX===25?n:25-n;
  const v={...view(x(10),attackX),blocked:false,turnover:false,activation:null,weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,x(10),7,'thrower'),unit(1,0,x(13),7,'catcher')]};
  const d=chooseReposition(v,new SearchBudget(20));
  assert.equal(d?.path.player,1);
  assert.ok(Math.abs(d.path.destination%26-attackX)<Math.abs(x(13)-attackX));
  assert.equal(d.path.success,1);
 }
});

test('V2 blocker approaches forward flank on offense and defended goal on defense',()=>{
 const unit=(id,side,x,y,role)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{role,ma:4,ag:2,st:4,skills:[]}}});
 for(const attackX of [25,0]){
  const x=n=>attackX===25?n:25-n;
  for(const own of [true,false]){
   const carrier=unit(own?0:16,own?0:1,x(10),7,'thrower');
   const p=unit(1,0,x(own?7:13),9,'blocker');
   const v={...view(x(10),attackX),blocked:false,turnover:false,activation:null,weather:'nice',ball:{kind:'held',player:carrier.id},players:[carrier,p]};
   const d=chooseReposition(v,new SearchBudget(20));
   assert.equal(d?.path.player,1);
   assert.equal(d.path.success,1);
   assert.ok((d.path.destination%26-p.cell%26)*(attackX===25?1:-1)*(own?1:-1)>0);
  }
 }
});

test('V2 blitzer advances on offense and closes distance on defense',()=>{
 const unit=(id,side,x,y,role)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{role,ma:6,ag:3,st:3,skills:[]}}});
 for(const attackX of [25,0]){
  const x=n=>attackX===25?n:25-n;
  for(const own of [true,false]){
   const carrier=unit(own?0:16,own?0:1,x(10),7,'thrower');
   const p=unit(1,0,x(own?10:20),10,'blitzer');
   const v={...view(x(10),attackX),blocked:false,turnover:false,activation:null,weather:'nice',ball:{kind:'held',player:carrier.id},players:[carrier,p]};
   const d=chooseReposition(v,new SearchBudget(20));
   assert.equal(d?.path.player,1);
   assert.equal(d.path.success,1);
   assert.ok((d.path.destination%26-p.cell%26)*(attackX===25?1:-1)*(own?1:-1)>0);
  }
 }
});

test('V2 thrower and runner prepare different support depths in both directions',()=>{
 const unit=(id,x,y,role)=>({id,side:0,cell:cell(x,y),status:'standing',activated:false,player:{profile:{role,ma:6,ag:3,st:3,skills:[]}}});
 for(const attackX of [25,0]){
  const x=n=>attackX===25?n:25-n;
  for(const role of ['thrower','runner']){
   const p=unit(1,x(10),11,role);
   const v={...view(x(10),attackX),blocked:false,turnover:false,activation:null,weather:'nice',ball:{kind:'held',player:0},players:[unit(0,x(10),7,'lineman'),p]};
   const d=chooseReposition(v,new SearchBudget(20));
   assert.equal(d?.path.player,1);
   assert.equal(d.path.success,1);
   assert.ok((d.path.destination%26-p.cell%26)*(attackX===25?1:-1)*(role==='thrower'?-1:1)>0);
  }
 }
});

import {chooseAttritionSupport} from '../dist/ai/v2/complementary.js';
test('V2 prepares an assist to convert equal strength into favorable block',()=>{
 const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{role:'lineman',ma:6,ag:3,st:3,skills:[]}}});
 const v={...view(20),blocked:false,turnover:false,activation:null,ball:{kind:'held',player:16},players:[unit(16,1,20,7),unit(17,1,10,7),unit(0,0,9,7),unit(1,0,10,9)]};
 const d=chooseAttritionSupport(v,new SearchBudget(30));
 assert.equal(d?.path.player,1);
 assert.equal(d.supportFor,0);
 assert.equal(d.path.success,1);
 assert.equal(chooseAttritionSupport(v,new SearchBudget(0)),undefined);
 const projected={...v,players:v.players.map(p=>p.id===1?{...p,cell:d.path.destination,activated:true}:p)};
 assert.equal(chooseAttritionBlock(projected,new SearchBudget(30))?.player,0);
});

import {attritionTargetValue} from '../dist/ai/v2/complementary.js';
test('V2 values corridor opponents and advanced scoring threats in both directions',()=>{
 const unit=(id,side,x,y,role='lineman')=>({id,side,cell:cell(x,y),status:'standing',player:{profile:{role,ma:6,ag:3,st:3,skills:[]}}});
 for(const attackX of [25,0]){
  const x=n=>attackX===25?n:25-n;
  const carrier=unit(0,0,x(10),7),front=unit(17,1,x(12),8),rear=unit(18,1,x(8),8);
  const v={...view(x(10),attackX),ball:{kind:'held',player:0},players:[carrier,front,rear]};
  assert.ok(attritionTargetValue(v,front)>attritionTargetValue(v,rear));
  const enemy=unit(16,1,x(10),7),receiver=unit(19,1,x(4),10,'catcher'),remote=unit(20,1,x(18),10,'catcher');
  const defense={...v,ball:{kind:'held',player:16},players:[enemy,receiver,remote]};
  assert.ok(attritionTargetValue(defense,receiver)>attritionTargetValue(defense,remote));
  assert.ok(attritionTargetValue(defense,enemy)>attritionTargetValue(defense,receiver));
 }
});

import {numericalBalance} from '../dist/ai/v2/complementary.js';
test('V2 numerical balance counts on-pitch players regardless of temporary status',()=>{
 const players=[{side:0,cell:cell(1,1),status:'standing',activated:true},{side:0,cell:cell(2,1),status:'prone'},{side:0,cell:cell(3,1),status:'stunned'},{side:1,cell:cell(4,1),status:'standing'},{side:1,cell:null,status:'ko'}];
 assert.equal(numericalBalance({...view(10),players}),2);
 assert.equal(numericalBalance({...view(10),side:1,players}),-2);
 assert.equal(numericalBalance({...view(10),players:players.slice(2)}),0);
});

import {assessCageMobility} from '../dist/ai/v2/coordination.js';
test('V2 cage mobility distinguishes open front and allied obstruction in both directions',()=>{
 for(const attackX of [25,0]){
  const x=attackX===25?11:9;
  const unit=(id,side,a,b,activated=false)=>({id,side,cell:cell(a,b),status:'standing',activated});
  const v={...view(10,attackX),ball:{kind:'held',player:0},players:[unit(0,0,10,7)]};
  assert.equal(assessCageMobility(v).state,'open');
  const front=[unit(1,0,x,6),unit(2,0,x,7),unit(3,0,x,8)];
  const blocked={...v,players:[...v.players,...front]};
  assert.equal(assessCageMobility(blocked).state,'needs-clearance');
  assert.equal(assessCageMobility(blocked).alliedObstructions.length,3);
  assert.equal(assessCageMobility({...blocked,players:blocked.players.map(p=>({...p,activated:true}))}).state,'blocked');
  assert.equal(assessCageMobility({...v,players:[...v.players,unit(16,1,x,7)]}).safeForwardCells.length,0);
 }
});
