import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {TacticalSnapshotSession} from '../dist/ai/v2/tactical-snapshot.js';
import {generateDestinations} from '../dist/ai/v2/destinations.js';
import {classifyReceiverDestinations} from '../dist/ai/v2/receiver-destinations.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,15,7),unit(1,0,17,5),unit(2,0,23,2)]});
function classify(v){const s=new TacticalSnapshotSession(v,new SearchBudget(20000)).snapshot(v.players[0].cell);return classifyReceiverDestinations(v,generateDestinations(v,s),s);}
test('receiver alternatives preserve depth, wings, handoff and pass positions',()=>{
 const v=view(),before=JSON.stringify(v),d=classify(v);
 for(const role of ['deep-receiver','wing','spread','unmarked','handoff-position','pass-position','endzone-receiver'])assert.ok(d.some(c=>c.roles.includes(role)),role);
 assert.ok(d.every(c=>c.candidate.player!==0&&!c.candidate.path.hasBall));
 assert.equal(JSON.stringify(v),before);
});
test('used transfers remain positioning hints and blizzard excludes long ranges',()=>{
 const d=classify({...view(),used:['pass','handoff'],weather:'blizzard'});
 assert.ok(d.length>0&&d.every(c=>!c.passUnused&&!c.handoffUnused&&c.passRange!=='long'&&c.passRange!=='bomb'));
});
test('no own standing carrier means no receiver classification',()=>{
 assert.deepEqual(classify({...view(),ball:{kind:'loose',cell:cell(15,7)}}),[]);
});
