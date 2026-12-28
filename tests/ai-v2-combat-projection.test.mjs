import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {projectCombat} from '../dist/ai/v2/combat-projection.js';
const team=(side,av=8)=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
const drive=(mobile=false,av=8)=>new Drive({teams:[team(0,av),team(1,av)],first:0,seed:1,weather:'nice',setup:[placements([0,1,2],[[12,6],[12,7],[12,8]]),placements([16,17,18],[[13,6],[13,7],[13,8]])],kickoffPlacement:[placements([0,1,2],[[mobile?5:6,7],[3,9],[3,11]]),placements([16,17,18],[[7,7],[14,6],[14,8]])],ballCell:cell(20,7),rerolls:[0,0]});
const macro=(kind,mobile=false)=>({kind,player:0,target:16,path:{player:0,destination:cell(6,7),steps:mobile?[{kind:'step',to:cell(6,7)}]:[],spent:mobile?1:0,success:1,hasBall:false},movementCost:mobile?1:0,movementSuccess:1,destination:null,searchTruncated:false,terminalCost:kind==='blitz'?1:0,resource:kind==='blitz'?'blitz':null});
const limits={replays:30000,drawsPerReplay:12,frontier:30000};
test('one die block preserves all mass and source state',()=>{
 // Synthetic high-armour fixture bounds the exhaustive double-knockdown tree.
 const d=drive(false,11),before=JSON.stringify(d.replayView()),events=JSON.stringify(d.events());
 const r=projectCombat(d,macro('block'),limits);
 assert.equal(r.complete,true);
 assert.ok(Math.abs(r.completedMass-1)<1e-9);
 const turnover=r.outcomes.filter(o=>o.result.execution.reason==='turnover').reduce((s,o)=>s+o.probability,0);
 assert.ok(Math.abs(turnover-1/3)<1e-9);
 assert.ok(r.outcomes.some(o=>o.result.changes.some(c=>c.player===16&&c.from!==c.to)));
 assert.ok(r.outcomes.some(o=>o.result.changes.some(c=>c.after==='injured'||c.after==='ko')));
 assert.equal(JSON.stringify(d.replayView()),before);assert.equal(JSON.stringify(d.events()),events);
});
test('bounded ordinary-armour block accounts for every omitted branch',()=>{
 const d=drive(),before=JSON.stringify(d.replayView());
 const r=projectCombat(d,macro('block'),{replays:128,drawsPerReplay:12,frontier:128});
 assert.ok(r.outcomes.length>0);assert.ok(r.omittedMass>0);assert.equal(r.complete,false);
 assert.ok(Math.abs(r.completedMass+r.omittedMass-1)<1e-9);
 assert.ok(Math.abs(r.omittedMass-r.pendingMass-r.frontierOmittedMass-r.drawOmittedMass)<1e-9);
 assert.equal(JSON.stringify(d.replayView()),before);
});
test('mobile blitz consumes resource on fork only',()=>{
 const d=drive(true),r=projectCombat(d,macro('blitz',true),limits);
 assert.ok(r.outcomes.length>0);
 assert.ok(r.outcomes.every(o=>o.result.view.used.includes('blitz')));
 assert.ok(!d.tacticalView().used.includes('blitz'));
 assert.ok(Math.abs(r.completedMass+r.omittedMass-1)<1e-9);
});
test('budget and invalid target do not invent combat outcomes',()=>{
 const d=drive(),r=projectCombat(d,macro('block'),{replays:1,drawsPerReplay:12,frontier:6});
 assert.equal(r.completedMass,0);assert.ok(Math.abs(r.omittedMass-1)<1e-9);
 assert.throws(()=>projectCombat(d,{...macro('block'),target:17},limits));
});

import {projectMatchAction} from '../dist/ai/v2/match-projection.js';
const match={half:1,turnsPerHalf:8,turns:[1,0],score:[0,0]};
test('underfunded match combat refuses before replay and preserves source',()=>{
 for(const kind of ['block','blitz']){
  const mobile=kind==='blitz',d=drive(mobile),before=JSON.stringify(d.replayView()),events=JSON.stringify(d.events());
  const r=projectMatchAction(d,macro(kind,mobile),{replays:1,drawsPerReplay:12,frontier:6},match,{combatCap:{paths:1,checks:1,candidates:1}});
  assert.equal(r.admission,'combat-budget-refused');
  assert.equal(r.replays,0);assert.equal(r.draws,0);assert.equal(r.outcomes.length,0);
  assert.equal(r.completedMass,0);assert.equal(r.pendingMass,1);assert.equal(r.omittedMass,1);assert.equal(r.complete,false);
  assert.equal(JSON.stringify(d.replayView()),before);assert.equal(JSON.stringify(d.events()),events);
 }
});
test('invalid replay limits cannot bypass validation on combat refusal',()=>{
 assert.throws(()=>projectMatchAction(drive(),macro('block'),{replays:-1,drawsPerReplay:12,frontier:6},match,{combatCap:{paths:1,checks:1,candidates:1}}),RangeError);
});

import {ComputationBudget,COMPUTATION_KINDS} from '../dist/ai/v2/computation-budget.js';
import {experimentalCombatPolicy} from '../dist/ai/v2/experimental-combat-policy.js';
import {executeMacro} from '../dist/ai/v2/macro-executor.js';
import {TurnClock} from '../dist/match/rules.js';
import {ScriptedProjectionRng,ProjectionDrawRequired} from '../dist/match/projection-rng.js';
for(const kind of ['block','blitz'])test(`funded projected ${kind} contains deterministic direct execution outcome`,()=>{
 const mobile=kind==='blitz',d=drive(mobile),action=macro(kind,mobile),cap={paths:64,checks:512,candidates:512};
 const budget=n=>new ComputationBudget(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,(cap[k]??0)*n])));
 const replayCount=30000,projectionLedger=budget(replayCount);
 const policy={...experimentalCombatPolicy,combatCap:cap,continuationLedger:projectionLedger,pushLedger:projectionLedger};
 const projected=projectMatchAction(d,action,{...limits,replays:replayCount},match,policy);
 assert.equal(projected.admission,'admitted');assert.ok(projected.outcomes.length>0);
 const script=[];
 let direct;
 for(let attempt=0;attempt<=12;attempt++){
  const rng=new ScriptedProjectionRng(script,12),clock=TurnClock.forProjection(match.half,0,match.turns,match.score,match.turnsPerHalf);
  const fork=d.forkForProjection(0).forkForProjection(0,rng,clock),ledger=budget(1);
  try{
   const execution=executeMacro(fork,action,structuredClone(match),{...experimentalCombatPolicy,continuationLedger:ledger,pushLedger:ledger});
   rng.assertConsumed();
   if(kind==='blitz')assert.ok(fork.tacticalView().used.includes('blitz'));
   if(fork.turnover&&!fork.closed&&fork.scorer===null&&!fork.activation&&!fork.tacticalView().blocked)fork.endTurn();
   direct={execution,view:fork.tacticalView(),events:fork.events(),rerolls:[...fork.rerolls],bribes:[...fork.bribes]};
   break;
  }catch(e){if(!(e instanceof ProjectionDrawRequired))throw e;script.push({domain:e.domain,value:0});}
  finally{ledger.close();}
 }
 assert.ok(direct);
 assert.ok(projected.outcomes.some(({result:o})=>{
  const {match:_,...view}=o.view;
  return JSON.stringify([o.execution,view,o.events,o.rerolls,o.bribes])===JSON.stringify([direct.execution,direct.view,direct.events,direct.rerolls,direct.bribes]);
 }));
 assert.ok(Object.values(projectionLedger.snapshot().reserved).every(n=>n===0));
 projectionLedger.close();
});

test('funded blitz projection exercises a selected post-impact continuation',()=>{
 const d=drive(true),cap={paths:64,checks:512,candidates:512};
 const ledger=new ComputationBudget(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,(cap[k]??0)*limits.replays])));
 const events=new Set();
 const policy={...experimentalCombatPolicy,combatCap:cap,continuationLedger:ledger,pushLedger:ledger,
  continuation:c=>c.paths.find(p=>p.path.success>=0.9)?.path??null,
  observe:e=>events.add(e)};
 try{
  const r=projectMatchAction(d,macro('blitz',true),limits,match,policy);
  assert.equal(r.admission,'admitted');
  assert.ok(events.has('continuation-selected'));
  // Enumerate the first draw explicitly, then choose the highest legal value
  // for subsequent draws. Require a completed direct continuation, not merely
  // an observer event from an interrupted projection replay.
  let direct;
  for(let first=0;first<6&&!direct;first++){
   const script=[];
   for(let attempt=0;attempt<=limits.drawsPerReplay;attempt++){
    const rng=new ScriptedProjectionRng(script,limits.drawsPerReplay);
    const clock=TurnClock.forProjection(match.half,0,match.turns,match.score,match.turnsPerHalf);
    const fork=d.forkForProjection(0).forkForProjection(0,rng,clock);
    const scope=new ComputationBudget(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,cap[k]??0])));
    const observed=new Set();
    try{
     const execution=executeMacro(fork,macro('blitz',true),structuredClone(match),{...policy,continuationLedger:scope,pushLedger:scope,observe:e=>observed.add(e)});
     rng.assertConsumed();
     if(execution.reason==='completed'&&observed.has('continuation-selected')&&execution.steps>2){
      direct={execution,view:fork.tacticalView(),events:fork.events(),rerolls:[...fork.rerolls],bribes:[...fork.bribes]};
     }
     break;
    }catch(e){
     if(!(e instanceof ProjectionDrawRequired))throw e;
     if(!script.length&&first>=e.domain)break;
     script.push({domain:e.domain,value:script.length?e.domain-1:first});
    }finally{scope.close();}
   }
  }
  assert.ok(direct,'expected completed direct blitz continuation');
  assert.ok(r.outcomes.some(({result:o})=>{
   const {match:_,...view}=o.view;
   return JSON.stringify([o.execution,view,o.events,o.rerolls,o.bribes])===JSON.stringify([direct.execution,direct.view,direct.events,direct.rerolls,direct.bribes]);
  }));
  assert.ok(Object.values(ledger.snapshot().reserved).every(n=>n===0));
 }finally{ledger.close();}
});
