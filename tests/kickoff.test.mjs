import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveKickEffect,recoveryAtRestart} from '../dist/match/kickoff.js';
import {TurnClock} from '../dist/match/rules.js';
const context={fame:[0,0],onPitch:[[0,1],[16,17]],assistants:[0,0],cheerleaders:[0,0],receivingTurns:3};
function rng(rolls=[],indexes=[]){return {die:n=>{const a=rolls.shift();assert.ok(a>=1&&a<=n);return a;},uniform:n=>{const a=indexes.shift();assert.ok(a>=0&&a<n);return a;}};}
test('all kickoff entries have explicit effect or decision',()=>{for(const [sum,kind] of [[2,'bribe'],[3,'riot'],[4,'perfect-defence'],[5,'high-kick'],[9,'quick-snap'],[10,'blitz']])assert.equal(resolveKickEffect(sum,context,rng([4])).kind,kind);});
test('riot boundary does not consume RNG',()=>{assert.equal(resolveKickEffect(3,{...context,receivingTurns:0},rng()).roll,0);});
test('cheering and coaching tie grant both rerolls',()=>{for(const sum of [6,8])assert.deepEqual(resolveKickEffect(sum,context,rng([2,2])).amount,[1,1]);});
test('staff and FAME determine extra reroll',()=>{assert.deepEqual(resolveKickEffect(8,{...context,fame:[1,0],assistants:[1,0]},rng([1,2])).amount,[1,0]);});
test('weather nice grants gust, rain does not',()=>{assert.equal(resolveKickEffect(7,context,rng([3,3])).gust,true);assert.equal(resolveKickEffect(7,context,rng([5,6])).gust,false);});
test('rock tie hits both teams, rolls injury without armor',()=>{assert.deepEqual(resolveKickEffect(11,context,rng([3,3,2,5,6,6],[1,0])).targets,[{id:17,injury:[2,5]},{id:0,injury:[6,6]}]);});
test('pitch invasion uses opposing FAME and natural one fails',()=>{const e=resolveKickEffect(12,{...context,fame:[2,0]},rng([1,4,6,5]));assert.deepEqual(e.targets,[17,0]);});
test('heat and KO return are independent restart checks',()=>{const e=recoveryAtRestart([3,4],[0,1],'heat',rng([1,2,3,4]));assert.deepEqual(e.unavailable,[0]);assert.deepEqual(e.returned,[4]);});
test('riot modifies both counters before normal turn',()=>{const c=new TurnClock(0);c.riot();assert.deepEqual(c.turns,[1,1]);c.beginDrive(0);assert.deepEqual(c.turns,[2,1]);assert.throws(()=>c.riot());});
test('opponent turn touchdown consumes scoring side turn',()=>{const c=new TurnClock(0);c.beginDrive(0);c.finish(1);assert.deepEqual(c.score,[0,1]);assert.deepEqual(c.turns,[1,1]);assert.equal(c.receiver,0);});
