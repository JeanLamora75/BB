import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS} from '../dist/index.js';
import {TurnClock,riotDelta} from '../dist/match/rules.js';
import {simulateMatch} from '../dist/ai/match.js';
import {labConfig} from '../dist/lab/config.js';
import {validateReplay} from '../dist/replay/replay.js';
import {campaignPlan} from '../dist/lab/campaign.js';
import {performancePlan} from '../dist/lab/performance.js';
const config={teams:['H','O'],levels:['A','B'],seed:21,receiver:0};
test('variable duration clock and riot at the true penultimate turn',()=>{
 for(const n of [8,10,15,20]){
 const c=new TurnClock(0,n);c.beginDrive(0);for(let i=0;i<2*n;i++)c.finish();assert.deepEqual(c.turns,[n,n]);assert.equal(c.phase,'half-time');c.secondHalf();c.beginDrive(1);for(let i=0;i<2*n;i++)c.finish();assert.equal(c.phase,'finished');assert.deepEqual(c.turns,[n,n]);assert.equal(riotDelta(n-1,undefined,n),-1);
 }
});
test('duration propagates to laboratory, campaigns, benchmarks and actual replay',()=>{
 for(const n of [10,15,20]){
 const m=simulateMatch([TEAMS[0],TEAMS[1]],['A','B'],21,0,undefined,n);assert.deepEqual(m.turns,[n,n]);assert.equal(m.replay.metadata.turnsPerHalf,n);validateReplay(m.replay);
 assert.equal(labConfig({...config,turnsPerHalf:n}).turnsPerHalf,n);
 assert.equal(campaignPlan({pairs:['HO'],comparisons:['BA'],masterSeed:1,blocks:1,turnsPerHalf:n}).cases[0].config.turnsPerHalf,n);
 assert.equal(performancePlan({teams:config.teams,levels:config.levels,seed:1,warmups:0,samples:1,stability:0,turnsPerHalf:n}).cases[0].config.turnsPerHalf,n);
 console.log('BB-DURATION '+JSON.stringify({turnsPerHalf:n,score:m.score,actions:m.statistics.teams.map(t=>t.actions),turns:m.turns}));
 }
 for(const n of [0,21,1.5,'15',null])assert.throws(()=>labConfig({...config,turnsPerHalf:n}));
});
