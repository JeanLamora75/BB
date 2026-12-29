import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {generateActivations} from '../dist/ai/v3/activations.js';
const unit=(id,side,x,y,status='standing')=>({id,side,cell:cell(x,y),status,activated:false,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const v={side:0,attackX:25,weather:'nice',ball:{kind:'loose',cell:cell(9,7)},players:[unit(0,0,10,7),unit(1,0,8,7),unit(2,0,5,5,'prone'),unit(16,1,11,7)],activation:null,used:[],bonus:false,bonusEligible:[],blocked:false,closed:false,landing:false,scorer:null,turnover:false};
test('V3 unified portfolio retains local blocks, movement, pickup, stand and moving blitz',()=>{
 const r=generateActivations(v);
 assert.deepEqual([...r.maps.keys()],[0,1,2]);
 assert.ok(r.actions.some(a=>a.kind==='block'&&a.actor===0&&a.target===16));
 assert.ok(r.actions.some(a=>a.kind==='move'&&a.actor===1&&a.hasBall));
 assert.ok(r.actions.some(a=>a.kind==='move'&&a.actor===2&&a.steps[0].kind==='stand'));
 assert.ok(r.actions.some(a=>a.kind==='blitz'&&a.actor===1&&a.target===16&&a.steps.length>0));
 assert.equal(r.actions.filter(a=>a.kind==='end-turn').length,1);
});
test('V3 portfolio preserves local blocks without reach and respects spent blitz',()=>{
 const r=generateActivations(v,new Map());
 assert.ok(r.actions.some(a=>a.kind==='block'));
 assert.ok(!generateActivations({...v,used:['blitz']}).actions.some(a=>a.kind==='blitz'));
 assert.deepEqual(generateActivations({...v,turnover:true}).actions,[{kind:'end-turn',reason:'turnover'}]);
});

test('V3 generates mobile transfers after pickup and mobile fouls',()=>{
 const state={...v,players:[unit(0,0,8,7),unit(1,0,10,7),unit(16,1,8,9,'prone')]};
 const {actions}=generateActivations(state);
 for(const kind of ['pass','handoff','foul'])assert.ok(actions.some(a=>a.kind===kind&&a.actor===0&&a.steps.length>0));
 const used=generateActivations({...state,used:['pass','handoff','foul']});
 assert.ok(!used.actions.some(a=>['pass','handoff','foul'].includes(a.kind)));
});
test('V3 transfers include already activated receivers and exclude nonstanding receivers',()=>{
 const state={...v,ball:{kind:'held',player:0},players:[unit(0,0,8,7),{...unit(1,0,9,7),activated:true},unit(2,0,8,8,'prone')]};
 const {actions}=generateActivations(state);
 assert.ok(actions.some(a=>a.kind==='handoff'&&a.actor===0&&a.target===1&&a.steps.length===0));
 assert.ok(!actions.some(a=>['pass','handoff'].includes(a.kind)&&a.target===2));
});
