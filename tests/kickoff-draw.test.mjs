import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {MatchSession} from '../dist/match/session.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
function fixture(seed){const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);m.prepare();return m;}
function settle(d){if(d.bonusActive)d.endTurn();for(let i=0;i<100&&d.landingActive;i++){if(d.pending)d.resolveFailure('decline');else if(d.ball.kind==='touchback')d.awardTouchback(d.touchbackOptions()[0]);else throw Error('missing decision');}assert.equal(d.landingActive,false);}
test('draw is deterministic, does not advance clock, rejects duplicate draw',()=>{const a=fixture(7),b=fixture(7);a.drawKickoff(setup,cell(7,7));b.drawKickoff(setup,cell(7,7));assert.deepEqual(a.kickoffPending,b.kickoffPending);assert.deepEqual(a.turns,[0,0]);assert.throws(()=>a.drawKickoff(setup,cell(7,7)));});
test('invalid target does not commit draw',()=>{const m=fixture(7);assert.throws(()=>m.drawKickoff(setup,cell(20,7)));assert.equal(m.kickoffPending,null);m.drawKickoff(setup,cell(7,7));});
test('all eleven generated events lead to normal turn after resolution',()=>{const seen=new Set();for(let seed=0;seed<1000&&seen.size<11;seed++){const m=fixture(seed);m.drawKickoff(setup,cell(7,7));const k=m.kickoffPending;if(seen.has(k.sum))continue;const d=m.resolveKickoff();settle(d);assert.deepEqual(m.turns,k.effect.kind==='riot'?[2,1]:[1,0]);d.assertConsistent();seen.add(k.sum);}assert.equal(seen.size,11);});
test('quick snap applies crossing before landing',()=>{for(let seed=0;seed<1000;seed++){const m=fixture(seed);m.drawKickoff(setup,cell(7,7));if(m.kickoffPending.effect.kind!=='quick-snap')continue;const d=m.resolveKickoff({placements:[{id:0,cell:cell(13,4)}]});assert.equal(d.player(0).cell,cell(13,4));settle(d);return;}throw Error('seed');});

test('irrelevant decisions are rejected without losing pending draw',()=>{for(let seed=0;seed<1000;seed++){const m=fixture(seed);m.drawKickoff(setup,cell(7,7));if(m.kickoffPending.effect.kind!=='bribe')continue;const before=m.kickoffPending;assert.throws(()=>m.resolveKickoff({placements:[]}));assert.throws(()=>m.resolveKickoff({highKickId:0}));assert.deepEqual(m.kickoffPending,before);settle(m.resolveKickoff());return;}throw Error('seed');});
test('pending event is a defensive copy',()=>{for(let seed=0;seed<1000;seed++){const m=fixture(seed);m.drawKickoff(setup,cell(7,7));const k=m.kickoffPending;if(k.effect.kind!=='bribe')continue;k.effect.amount[0]=99;assert.deepEqual(m.kickoffPending.effect.amount,[1,1]);return;}throw Error('seed');});
