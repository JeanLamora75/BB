import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {TacticalSnapshotSession} from '../dist/ai/v2/tactical-snapshot.js';
import {generateDestinations} from '../dist/ai/v2/destinations.js';
import {classifyCarrierDestinations} from '../dist/ai/v2/carrier-destinations.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,22,7),unit(1,0,20,6),unit(2,1,23,8)]});
function classify(v){const s=new TacticalSnapshotSession(v,new SearchBudget(20000)).snapshot(v.players[0].cell);return classifyCarrierDestinations(v,generateDestinations(v,s),s);}
test('carrier retains score, escape, lateral, retreat and risky alternatives',()=>{
 const v=view(),before=JSON.stringify(v),d=classify(v);
 for(const role of ['score','escape','flank','retreat','ambitious-progress','prepare'])assert.ok(d.some(c=>c.roles.includes(role)),role);
 assert.ok(d.every(c=>c.candidate.player===0&&c.candidate.path.hasBall&&!c.nearbyProtectors.includes(0)));
 assert.equal(JSON.stringify(v),before);
});
test('recovery paths are classified without assuming guaranteed possession',()=>{
 const v={...view(),ball:{kind:'loose',cell:cell(21,7)}};
 const d=classify(v);
 assert.ok(d.some(c=>c.roles.includes('recover')&&c.candidate.path.success<1));
 assert.ok(d.every(c=>c.candidate.path.hasBall));
});
test('unavailable opponent coverage is not safety',()=>{
 const d=classify({...view(),match:{half:1,turns:[3,8],score:[0,0]}});
 assert.ok(d.length>0&&d.every(c=>c.opponentCoverageIncomplete));
});
