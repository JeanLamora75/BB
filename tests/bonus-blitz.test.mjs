import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {MatchSession} from '../dist/match/session.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function fixture(landing=cell(7,7),seed=1){const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);m.prepare();const d=m.startNormalFixture([xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))],landing,{kind:'blitz'});return {m,d};}
test('bonus turn uses kicking side and leaves clock untouched',()=>{const {m,d}=fixture();assert.equal(m.phase,'bonus');assert.deepEqual(m.turns,[0,0]);assert.equal(d.side,1);assert.equal(d.bonusActive,true);d.endTurn();settle(d);assert.equal(m.phase,'turn');assert.deepEqual(m.turns,[1,0]);assert.equal(d.side,0);});
test('initially marked players and receiving players cannot activate',()=>{const {d}=fixture();assert.ok(!d.bonusEligible.includes(16));assert.ok(d.bonusEligible.includes(24));assert.throws(()=>d.begin(16,'move'));assert.throws(()=>d.begin(0,'move'));assert.throws(()=>d.begin(24,'block'));d.begin(24,'move');d.finishAction();});
test('bonus collective blitz limited and reset for normal turns',()=>{const {m,d}=fixture();d.begin(24,'blitz');d.finishAction();assert.throws(()=>d.begin(25,'blitz'));d.endTurn();settle(d);d.endTurn();assert.deepEqual(m.turns,[1,1]);d.begin(24,'blitz');d.finishAction();d.assertConsistent();});
test('bonus represents ball explicitly as airborne',()=>{const {d}=fixture();assert.equal(d.ball.kind,'airborne');d.endTurn();assert.notEqual(d.ball.kind,'airborne');assert.equal(d.bonusEligible.length,0);});

function settle(d){for(let i=0;i<100&&d.landingActive;i++){if(d.pending)d.resolveFailure('decline');else if(d.ball.kind==='touchback')d.awardTouchback(d.touchbackOptions()[0]);else throw Error('missing decision');}assert.equal(d.landingActive,false);}
test('landing bounce is mandatory on empty square',()=>{const {d}=fixture();d.endTurn();assert.ok(d.events().some(e=>e.type==='kickoff-bounce'));settle(d);d.assertConsistent();});
test('touchback keeps clock stopped until legal recipient chosen',()=>{const {d,m}=fixture(cell(18,8));d.endTurn();assert.equal(d.ball.kind,'touchback');assert.equal(m.phase,'landing');assert.deepEqual(m.turns,[0,0]);assert.throws(()=>d.begin(0,'move'));assert.throws(()=>d.awardTouchback(16));d.awardTouchback(0);assert.deepEqual(d.ball,{kind:'held',player:0});assert.deepEqual(m.turns,[1,0]);d.assertConsistent();});
test('team reroll prohibited on kickoff catch',()=>{let found=false;for(let seed=0;seed<1000;seed++){const {d}=fixture(cell(7,7),seed);d.endTurn();if(!d.pending)continue;assert.ok(!d.retryOptions().includes('team'));assert.throws(()=>d.resolveFailure('team'));settle(d);found=true;break;}assert.ok(found);});
