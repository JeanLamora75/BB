import test from 'node:test';
import assert from 'node:assert/strict';
import {createCollectivePlan} from '../dist/ai/v2/collective-plan.js';
import {matchesTask,reviseCollectivePlans} from '../dist/ai/v2/collective-revision.js';
const task={id:'recover',actor:0,role:'recovery',dependsOn:[],conditions:[],destination:null,resource:null,actionKind:'move'};
test('recovery requires a path ending with possession',()=>{
 const a={kind:'move',player:0,resource:null,path:{hasBall:false}};
 assert.equal(matchesTask(task,a),false);
 assert.equal(matchesTask(task,{...a,path:{hasBall:true}}),true);
});
test('ready plan without current macro releases reservations',()=>{
 const view={side:0,attackX:25,match:{half:1,turns:[2,1]},players:[{id:0,side:0,cell:10,status:'standing',activated:false}],used:[],ball:{kind:'loose',cell:11},activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false};
 const p=createCollectivePlan({id:'recover',side:0,half:1,turn:2,objective:'recover',primary:0,tasks:[task]});
 const end={kind:'end-turn',reason:'choice'};
 const r=reviseCollectivePlans(view,[p],[end]);
 assert.equal(r.registry.plans[0].reason,'no-current-macro');
 assert.equal(r.registry.reservations.length,0);
 assert.deepEqual(r.direct,[end]);
});
