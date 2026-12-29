import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeReferenceContext,squareThreat} from '../dist/ai/v3/context.js';
import {cell} from '../dist/index.js';
const unit=(id,side,x,y,status='standing')=>({id,side,cell:cell(x,y),status,activated:false,player:{profile:{ma:6,skills:[]}}});
const view=()=>({side:0,attackX:25,ball:{kind:'held',player:0},players:[unit(0,0,20,7),unit(1,0,19,7),unit(16,1,21,7)],activation:null,blocked:false,turnover:false,bonus:false,bonusEligible:[],match:{half:1,turnsPerHalf:8,turns:[7,6],score:[0,1]}});
test('V3 reference context distinguishes possession and urgency',()=>{
 const v=view(),c=analyzeReferenceContext(v);
 assert.equal(c.possession,'own');assert.equal(c.remaining,1);assert.equal(c.margin,-1);
 assert.equal(c.goalDistance,5);assert.equal(c.canThreatenScore,true);assert.equal(c.threat,'contact');
 assert.deepEqual(c.ownNear,[1]);assert.deepEqual(c.opponentsNear,[16]);
 assert.equal(analyzeReferenceContext({...v,ball:{kind:'held',player:16}}).possession,'opponent');
 assert.equal(analyzeReferenceContext({...v,ball:{kind:'loose',cell:cell(10,7)}}).possession,'loose');
});
test('V3 geometric threat distinguishes ordinary and extended reach',()=>{
 const v={...view(),players:[unit(16,1,10,7)]};
 assert.equal(squareThreat(v,cell(16,7),0),'normal');
 assert.equal(squareThreat(v,cell(17,7),0),'one-gfi');
 assert.equal(squareThreat(v,cell(18,7),0),'extended');
 assert.equal(squareThreat(v,cell(19,7),0),'outside');
});
