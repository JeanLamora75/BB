import test from 'node:test';
import assert from 'node:assert/strict';
import { cell } from '../dist/index.js';
import { SearchBudget } from '../dist/ai/paths.js';
import { chooseOffense } from '../dist/ai/v2/offense.js';

const player = (at) => ({id:1,side:0,cell:at,status:'standing',activated:false,spent:0,
  leapUsed:false,dodgeUsed:false,player:{profile:{ma:6,ag:3,skills:[]}}});
const view = (x,ball={kind:'held',player:1}) => ({
  side:0,attackX:25,weather:'nice',ball,players:[player(cell(x,7))],
  activation:null,used:[],bonus:false,bonusEligible:[],blocked:false,turnover:false,
  match:{half:1,turns:[7,7],score:[0,0],turnsPerHalf:8}
});
test('V2 chooses an available scoring route',()=>{
  const d=chooseOffense(view(24),new SearchBudget(250));
  assert.equal(d.kind,'move');assert.equal(d.intention,'SCORE');assert.equal(d.path.success,1);
});
test('V2 advances a carrier outside scoring range',()=>{
  const d=chooseOffense(view(10),new SearchBudget(250));
  assert.equal(d.kind,'move');assert.equal(d.intention,'ADVANCE_BALL');
});
test('V2 targets a nearby loose ball',()=>{
  const d=chooseOffense(view(10,{kind:'loose',cell:cell(11,7)}),new SearchBudget(250));
  assert.equal(d.kind,'move');assert.equal(d.intention,'RECOVER_BALL');
});
test('V2 respects exhausted budget and unsupported activation',()=>{
  assert.deepEqual(chooseOffense(view(10),new SearchBudget(0)),{kind:'end',reason:'budget-exhausted'});
  assert.deepEqual(chooseOffense({...view(10),activation:{id:1,action:'move'}},new SearchBudget(250)),{kind:'end',reason:'unsupported-context'});
});
