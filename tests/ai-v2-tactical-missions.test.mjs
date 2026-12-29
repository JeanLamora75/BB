import test from 'node:test';
import assert from 'node:assert/strict';
import {assignTacticalMissions} from '../dist/ai/v2/tactical-missions.js';
import {ComputationBudget,COMPUTATION_KINDS} from '../dist/ai/v2/computation-budget.js';
const budget=checks=>new ComputationBudget(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,k==='checks'?checks:0])));
const player=(id,cell,side=0)=>({id,cell,side,status:'standing',activated:false});
const view={side:0,attackX:25,ball:{kind:'held',player:1},players:[player(1,180),player(2,181),player(3,182),player(4,183),player(5,184),player(6,185)],blocked:false,turnover:false,bonus:false,activation:null};
test('mission checks remain bounded and zero allowance is harmless',()=>{
 for(const checks of [0,1,16,64,1000]){
  const ledger=budget(checks);
  const missions=assignTacticalMissions(view,ledger);
  assert.ok(ledger.snapshot().used.checks<=checks);
  assert.equal(new Set([...missions.values()].flat()).size,missions.size);
  assert.ok(!missions.has(1));
  if(checks===0)assert.equal(missions.size,0);
  ledger.close();
 }
});
test('ample allowance preserves unbounded mission assignments',()=>{
 const ledger=budget(10000);
 const expected=assignTacticalMissions(view);
 assert.ok(expected.size>0);
 assert.deepEqual(assignTacticalMissions(view,ledger),expected);
 assert.ok(ledger.snapshot().used.checks>0);
 ledger.close();
});
test('loose ball does not consume mission candidate checks',()=>{
 const ledger=budget(10);
 assert.equal(assignTacticalMissions({...view,ball:{kind:'loose',cell:180}},ledger).size,0);
 assert.equal(ledger.remaining('checks'),10);
 ledger.close();
});

test('preference ordered search saves checks on open defensive targets',()=>{
 const defensive={...view,players:[player(1,180,1),player(2,181)]};
 const ledger=budget(100);
 const expected=assignTacticalMissions(defensive);
 assert.equal(expected.size,1);
 assert.deepEqual(assignTacticalMissions(defensive,ledger),expected);
 assert.equal(ledger.snapshot().used.checks,1);
 ledger.close();
 const minimal=budget(1);
 assert.deepEqual(assignTacticalMissions(defensive,minimal),expected);
 minimal.close();
});

test('standing player receives first pressure mission before equally close prone player',()=>{
 const defensive={...view,players:[player(1,180,1),{...player(2,181),status:'prone'},player(3,179)]};
 const missions=assignTacticalMissions(defensive);
 assert.equal([...missions.keys()][0],3);
 assert.ok(missions.has(2));
});

test('defender with sufficient movement takes priority over closer defender with a deficit',()=>{
 const slow={...player(2,183),player:{profile:{ma:1}}};
 const mobile={...player(3,184),player:{profile:{ma:6}}};
 const defensive={...view,players:[player(1,180,1),slow,mobile]};
 const missions=assignTacticalMissions(defensive);
 assert.equal([...missions.keys()][0],3);
 assert.ok(missions.has(2));
 const ledger=budget(100);
 assert.deepEqual(assignTacticalMissions(defensive,ledger),missions);
 ledger.close();
});
