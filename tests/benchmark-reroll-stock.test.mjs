import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {rerollStockMetrics} from '../scripts/bb-benchmark-reroll-stock.mjs';
const e=(type,data={})=>({type,data});
const owner=id=>Number.isInteger(id)?Math.floor(id/16):null;
const start=(half,stock0=3,stock1=3)=>e('reroll-half-start',{half,stock0,stock1});
const end=(half,stock0,stock1=3)=>e('reroll-half-end',{half,stock0,stock1});
const turn=()=>e('turn-start',{side:0});
const dice=(player=0,source='team')=>e('dice-reroll',{player,source});
test('stock: separate halves, gains, skills, teams and bonus consumption',()=>{
 const a=rerollStockMetrics([start(1),e('reroll-stock-gain',{side:0,amount:1,stock:4}),e('bonus-start',{side:0}),dice(),e('bonus-end'),turn(),dice(0,'skill'),dice(),e('turn-end'),end(1,2),start(2),turn(),e('block-reroll',{player:0}),e('turn-end'),end(2,2)],0,owner);
 const h=a.halves[1];assert.equal(h.initialStock,3);assert.equal(h.gains,1);assert.equal(h.consumedDice,2);assert.equal(h.consumedBonus,1);assert.equal(h.remainingStock,2);assert.equal(h.balanced,1);assert.equal(a.halves[2].consumedBlock,1);assert.equal(a.halves[2].balanced,1);
});
test('stock: count exhaustion and later replenishment',()=>{
 const h=rerollStockMetrics([start(1,1),turn(),dice(),e('turn-end'),e('reroll-stock-gain',{side:0,amount:1,stock:1}),turn(),dice(),end(1,0)],0,owner).halves[1];
 assert.equal(h.exhaustions,2);assert.deepEqual({...h.exhaustedAtObservedTurn},{1:1,2:1});assert.equal(h.balanced,1);
});
test('stock: distinguish unused retry from stock and deduplicate turnovers',()=>{
 const t=e('turnover',{side:0,cause:'dodge'});
 const h=rerollStockMetrics([start(1),turn(),t,t,e('turn-end'),turn(),dice(),t,e('turn-end'),e('bonus-start',{side:0}),t,e('bonus-end'),end(1,2)],0,owner).halves[1];
 assert.equal(h.turnovers,2);assert.equal(h.turnoversWithStock,2);assert.equal(h.turnoversWithUnusedTeamRetry,1);assert.equal(h.turnoversRetryUnknown,1);assert.equal(h.bonusTurnovers,1);
});
test('stock: flag inconsistent, missing and invalid accounting',()=>{
 const a=rerollStockMetrics([dice(),start(1,0),turn(),dice(),end(1,1),end(1,1)],0,owner);
 assert.equal(a.unattributedConsumption,1);assert.equal(a.invalidEvents,1);assert.equal(a.halves[1].stockMismatches,1);assert.equal(a.halves[1].imbalanced,1);
 assert.throws(()=>rerollStockMetrics([],2,owner));
});
test('stock: attribute opponent consumption separately',()=>{
 const events=[start(1),e('turn-start',{side:1}),dice(16),e('turn-end'),end(1,3,2)];
 assert.equal(rerollStockMetrics(events,0,owner).halves[1].consumedDice,0);
 assert.equal(rerollStockMetrics(events,1,owner).halves[1].consumedDice,1);
});

test('stock: compiled match emits complete and balanced half accounting',()=>{
 const m=simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],42,0);
 for(const type of ['reroll-half-start','reroll-half-end'])assert.deepEqual(m.events.filter(e=>e.type===type).map(e=>e.data.half),[1,2],type+' missing or duplicated; rebuild with pnpm run build');
 for(const side of [0,1]){
  const a=rerollStockMetrics(m.events,side,owner);
  assert.equal(a.unattributedConsumption,0);assert.equal(a.invalidEvents,0);
  assert.deepEqual(Object.keys(a.halves),['1','2']);
  for(const h of Object.values(a.halves)){
   assert.equal(h.started,1);assert.equal(h.ended,1);assert.equal(h.balanced,1);assert.equal(h.imbalanced,0);assert.equal(h.stockMismatches,0);
   assert.equal(h.initialStock+h.gains-h.consumedDice-h.consumedBlock,h.remainingStock);
  }
 }
});
