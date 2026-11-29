import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {MatchSession} from '../dist/match/session.js';
import {TurnClock} from '../dist/match/rules.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function setup(available,half){return available.map((ids,s)=>ids.slice(0,11).map((id,i)=>{const [x,y]=xy[i];return {id,cell:cell((s===0)===(half===1)?x:25-x,y)};}));}
test('normal fixture closes after 16 turns, swaps sides, closes at 32',()=>{const m=new MatchSession([TEAMS[0],TEAMS[0]],1,0);for(let h=1;h<=2;h++){const a=m.prepare();assert.equal(m.half,h);assert.equal(m.receiver,h-1);assert.deepEqual(m.rerolls,[3,3]);const d=m.startNormalFixture(setup(a,h),cell(7,7));for(let i=0;i<16;i++)d.endTurn();assert.ok(d.closed);assert.throws(()=>d.endTurn());assert.equal(m.phase,h===1?'half-time':'finished');assert.deepEqual(m.turns,[8,8]);}m.finishFixture();assert.deepEqual(m.score,[0,0]);assert.equal(m.events().filter(e=>e.type==='turn-end').length,32);});
test('empty setup advances both counters and awards anonymous touchdown',()=>{const c=new TurnClock(0);c.emptySetup([0,4]);assert.deepEqual(c.turns,[2,2]);assert.deepEqual(c.score,[0,1]);assert.equal(c.receiver,0);for(let i=0;i<3;i++)c.emptySetup([0,0]);assert.equal(c.phase,'half-time');assert.deepEqual(c.score,[0,1]);});
test('invalid placement does not consume clock',()=>{const m=new MatchSession([TEAMS[0],TEAMS[0]],2,0);const a=m.prepare();assert.throws(()=>m.startNormalFixture([[],[]],cell(7,7)));assert.deepEqual(m.turns,[0,0]);m.startNormalFixture(setup(a,1),cell(7,7));assert.deepEqual(m.turns,[1,0]);});
