import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {blockPreparations,referenceRisk} from '../dist/ai/v3/preparation.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{ma:6,ag:3,st:3,skills:[]}}});
const v={side:0,attackX:25,weather:'nice',ball:{kind:'loose',cell:cell(20,7)},players:[unit(0,0,10,7),unit(1,0,8,6),unit(16,1,11,7)],activation:null,used:[],bonus:false,bonusEligible:[],blocked:false,closed:false,landing:false,scorer:null,turnover:false,teamRerollAvailable:false,match:{half:1,turnsPerHalf:8,turns:[3,3],score:[0,0]}};
test('V3 support preparation improves actual regulatory block dice',()=>{
 const path={player:1,destination:cell(10,6),steps:[{kind:'step',to:cell(9,6)},{kind:'step',to:cell(10,6)}],spent:2,success:1,hasBall:false,leapUsed:false,dodgeCredit:false};
 const result=blockPreparations(v,new Map([[1,{player:1,paths:[path],expanded:1}]]));
 assert.ok(result.some(p=>p.attacker===0&&p.target===16&&p.before.dice===1&&p.after.dice===2));
});
test('V3 risk thresholds adapt to time and reroll availability',()=>{
 assert.equal(referenceRisk(v).touchdown,.6);
 assert.equal(referenceRisk({...v,teamRerollAvailable:true}).touchdown,.5);
 assert.equal(referenceRisk({...v,match:{...v.match,turns:[7,3]}}).touchdown,.01);
 assert.equal(referenceRisk({...v,match:{...v.match,score:[0,1]}}).allowStall,false);
});
