import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {MatchSession} from '../dist/match/session.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function fixture(landing=cell(7,7),seed=1){const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);m.prepare();const d=m.startNormalFixture([xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))],landing,{kind:'blitz'});return {m,d};}
import {playReferenceBonus} from '../dist/ai/v3/bonus.js';
test('V3 bonus resolves legal activations and preserves receiving turn',()=>{
 const {m,d}=fixture(cell(18,8));
 const eligible=new Set(d.bonusEligible);
 const result=playReferenceBonus(d,{half:m.half,turns:m.turns,score:m.score,turnsPerHalf:8});
 assert.equal(d.bonusActive,false);
 assert.ok(result.actions<=eligible.size);
 for(const e of d.events().filter(e=>e.type==='action-start'))assert.ok(eligible.has(e.data.player));
 while(d.landingActive){
  if(d.pending)d.resolveFailure('decline');
  else if(d.ball.kind==='touchback')d.awardTouchback(d.touchbackOptions()[0]);
  else throw Error('missing landing decision');
 }
 assert.deepEqual(m.turns,[1,0]);assert.equal(d.side,0);d.assertConsistent();
});
