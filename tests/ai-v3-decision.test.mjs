import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {generateActivations} from '../dist/ai/v3/activations.js';
import {buildReferenceDecision} from '../dist/ai/v3/decision.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const v={side:0,attackX:25,weather:'nice',ball:{kind:'loose',cell:cell(9,7)},players:[unit(0,0,8,7),unit(1,0,10,7),unit(16,1,11,7)],activation:null,used:[],bonus:false,bonusEligible:[],blocked:false,closed:false,landing:false,scorer:null,turnover:false};
test('V3 reference decision annotates without excluding candidates',()=>{
 const raw=generateActivations(v),decision=buildReferenceDecision(v);
 assert.deepEqual(decision.actions.map(a=>a.action),raw.actions);
 assert.deepEqual(decision.diagnostics.eligible,[0,1]);
 assert.deepEqual(decision.diagnostics.missingMaps,[]);
 assert.ok(decision.actions.some(a=>a.mission?.role==='pickup'&&a.fulfillsMission));
 assert.ok(decision.actions.some(a=>a.action.kind==='end-turn'));
});
test('V3 turnover is distinct from a tactical decision',()=>{
 const d=buildReferenceDecision({...v,turnover:true});
 assert.equal(d.phase,'turnover');
 assert.equal(d.diagnostics.coverage,'not-applicable');
 assert.equal(d.missions.length,0);
 assert.deepEqual(d.actions.map(a=>a.action),[{kind:'end-turn',reason:'turnover'}]);
});
