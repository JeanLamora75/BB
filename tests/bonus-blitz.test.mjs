import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {MatchSession} from '../dist/match/session.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function fixture(){const m=new MatchSession([TEAMS[0],TEAMS[0]],1,0);m.prepare();const d=m.startNormalFixture([xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))],cell(7,7),{kind:'blitz'});return {m,d};}
test('bonus turn uses kicking side and leaves clock untouched',()=>{const {m,d}=fixture();assert.equal(m.phase,'bonus');assert.deepEqual(m.turns,[0,0]);assert.equal(d.side,1);assert.equal(d.bonusActive,true);d.endTurn();assert.equal(m.phase,'turn');assert.deepEqual(m.turns,[1,0]);assert.equal(d.side,0);});
test('initially marked players and receiving players cannot activate',()=>{const {d}=fixture();assert.ok(!d.bonusEligible.includes(16));assert.ok(d.bonusEligible.includes(24));assert.throws(()=>d.begin(16,'move'));assert.throws(()=>d.begin(0,'move'));assert.throws(()=>d.begin(24,'block'));d.begin(24,'move');d.finishAction();});
test('bonus collective blitz limited and reset for normal turns',()=>{const {m,d}=fixture();d.begin(24,'blitz');d.finishAction();assert.throws(()=>d.begin(25,'blitz'));d.endTurn();d.endTurn();assert.deepEqual(m.turns,[1,1]);d.begin(24,'blitz');d.finishAction();d.assertConsistent();});
test('bonus does not pick up airborne fixture ball',()=>{const {d}=fixture();assert.equal(d.ball.kind,'loose');d.endTurn();assert.equal(d.ball.kind,'loose');assert.equal(d.bonusEligible.length,0);});
