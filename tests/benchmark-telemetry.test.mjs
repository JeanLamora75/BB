import test from 'node:test';
import assert from 'node:assert/strict';
import {turnoverMetrics} from '../scripts/bb-benchmark-turnovers.mjs';
import {rerollMetrics} from '../scripts/bb-benchmark-rerolls.mjs';
import {activationMetrics} from '../scripts/bb-benchmark-activations.mjs';
const e=(type,data={})=>({type,data});
test('turnovers: separate duplicate, bonus and unattributed signals',()=>{
 const events=[e('turnover',{side:0,cause:'block'}),e('turn-start',{side:0}),e('turnover',{side:0,cause:'dodge'}),e('turnover',{side:0,cause:'transfer'}),e('turn-end'),e('bonus-start',{side:0}),e('turnover',{side:0,cause:'gfi'}),e('bonus-end'),e('turn-start',{side:1}),e('turnover',{side:1,cause:'pickup'}),e('turn-end'),e('turn-start',{side:0}),e('turnover',{side:0})];
 const a=turnoverMetrics(events,0);
 assert.equal(a.total,2);assert.deepEqual({...a.byCause},{dodge:1,unknown:1});
 assert.equal(a.signals,5);assert.equal(a.duplicateSignals,1);assert.equal(a.bonusSignals,1);assert.equal(a.unattributedSignals,1);
 assert.equal(turnoverMetrics(events,1).total,1);
});
test('rerolls: attribute skills, team dice and block separately',()=>{
 const events=[e('turn-start',{side:0}),e('dice-reroll',{player:0,source:'skill',check:'dodge',roll:4,required:3}),e('dice-reroll',{player:1,source:'team',check:'pickup',roll:1,required:3}),e('block-reroll',{player:0}),e('dice-reroll',{player:16,source:'skill',check:'catch',roll:6,required:3}),e('dice-reroll',{player:0,source:'skill',check:'catch',roll:4})];
 const a=rerollMetrics(events,0,id=>Number.isInteger(id)?Math.floor(id/16):null);
 assert.equal(a.skill,2);assert.equal(a.teamDice,1);assert.equal(a.teamBlock,1);assert.equal(a.team,2);
 assert.equal(a.successfulDice,1);assert.equal(a.failedDice,1);assert.equal(a.unknownDiceOutcome,1);
 assert.deepEqual({...a.byCheck},{dodge:1,pickup:1,catch:1});
});
test('rerolls: accepted failures exclude successful and unmatched rolls',()=>{
 const events=[e('turn-start',{side:0}),e('dice-roll',{player:0,check:'dodge',required:3}),e('dice-accepted',{player:0,check:'dodge',roll:2}),e('dice-roll',{player:0,check:'gfi',required:2}),e('dice-accepted',{player:0,check:'gfi',roll:5}),e('dice-accepted',{player:0,check:'gfi',roll:1})];
 assert.equal(rerollMetrics(events,0,()=>0).acceptedFailedDice,1);
});
const frame=(turn,activation,turnover=false,extra={})=>({state:{half:1,turns:[turn,0],phase:'turn',drive:{view:{side:0,bonus:false,landing:false,activation:activation===null?null:{id:activation},turnover,ball:{kind:'held',player:1},players:[{id:0,side:0,cell:1,status:'standing',activated:true},{id:1,side:0,cell:2,status:'standing',activated:true},{id:2,side:0,cell:3,status:'prone',activated:false},{id:3,side:0,cell:4,status:'stunned',activated:false}],...extra}}}});
test('activations: deduplicate frames and count remaining eligible players',()=>{
 const a=activationMetrics([frame(1,0),frame(1,0),frame(1,1),frame(1,null,true),frame(1,null,true),frame(2,1,false,{bonus:true}),frame(2,1)],0);
 assert.deepEqual(a,{observedTurns:2,activations:3,carrierActivationSamples:2,carrierActivationRankSum:3,observedTurnovers:1,activationsBeforeTurnover:2,availableAtTurnover:1});
});
test('empty telemetry and invalid side',()=>{
 assert.equal(turnoverMetrics([],0).total,0);
 assert.equal(rerollMetrics([],1,()=>null).team,0);
 assert.equal(activationMetrics([],0).observedTurns,0);
 assert.throws(()=>turnoverMetrics([],2));assert.throws(()=>rerollMetrics([],2,()=>null));assert.throws(()=>activationMetrics([],2));
});

const ownerRetry=id=>Number.isInteger(id)?Math.floor(id/16):null;
const retry=(player,check,decision,reason,chance=.5,bonus=false,side=0)=>e('ai-retry-decision',{player,check,decision,reason,chance,bonus,side});
test('retry decisions distinguish voluntary refusals, unavailable retries and bonus turns',()=>{
 const events=[retry(0,'pickup','decline','no_stock'),retry(0,'dodge','decline','insufficient_gain',.5),retry(1,'block','decline','strategic_reserve',.75,true),retry(16,'pickup','decline','already_used',.5,false,1),retry(0,'catch','decline','rule_forbidden')];
 const a=rerollMetrics(events,0,ownerRetry).decisions;
 assert.equal(a.total,4);assert.equal(a.declined,4);assert.equal(a.availableRefused,2);
 assert.equal(a.availableRefusedChanceSum,1.25);assert.equal(a.availableRefusedChanceSamples,2);
 assert.equal(a.normal,3);assert.equal(a.bonus,1);
 assert.equal(a.byCheck.block.byReason.strategic_reserve,1);
 assert.equal(rerollMetrics(events,1,ownerRetry).decisions.total,1);
});
test('retry outcomes match dice by player, check and source only once',()=>{
 const events=[e('turn-start',{side:0}),retry(0,'pickup','team','team_used'),e('dice-reroll',{player:0,check:'pickup',source:'team',roll:5,required:3}),e('dice-reroll',{player:0,check:'pickup',source:'team',roll:5,required:3}),retry(1,'dodge','skill','skill_used'),e('dice-reroll',{player:1,check:'dodge',source:'skill',roll:1,required:3}),retry(1,'catch','team','team_used'),e('turn-end')];
 const a=rerollMetrics(events,0,ownerRetry).outcomes;
 assert.equal(a.matchedDice,2);assert.equal(a.successfulDice,1);assert.equal(a.failedDice,1);assert.equal(a.unmatchedDecisions,1);
});
test('retry outcomes distinguish observed block results and incomplete journals',()=>{
 const events=[e('turn-start',{side:0}),retry(0,'block','team','team_used'),e('block-reroll',{player:0}),e('block-selected',{attacker:0}),e('action-end',{player:0}),retry(1,'block','team','team_used'),e('block-reroll',{player:1}),e('block-selected',{attacker:1}),e('knockdown',{player:1,cause:'block'}),e('action-end',{player:1}),e('turnover',{side:0,cause:'block'}),e('turn-end'),e('turn-start',{side:0}),retry(0,'block','team','team_used'),e('block-reroll',{player:0}),e('turn-end')];
 const a=rerollMetrics(events,0,ownerRetry).outcomes;
 assert.equal(a.matchedBlock,3);assert.equal(a.blockWithoutAttackerDown,1);assert.equal(a.blockWithAttackerDown,1);assert.equal(a.unknownBlock,1);
});
test('retry outcomes never correlate decisions across turn boundaries',()=>{
 const events=[e('turn-start',{side:0}),retry(0,'pickup','team','team_used'),e('turn-end'),e('turn-start',{side:0}),e('dice-reroll',{player:0,check:'pickup',source:'team',roll:6,required:3})];
 const a=rerollMetrics(events,0,ownerRetry).outcomes;
 assert.equal(a.matchedDice,0);assert.equal(a.unmatchedDecisions,1);
});
