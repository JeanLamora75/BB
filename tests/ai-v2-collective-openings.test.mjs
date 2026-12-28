import test from 'node:test';
import assert from 'node:assert/strict';
import {createCollectivePlan,refreshCollectivePlan,recordCollectiveTask} from '../dist/ai/v2/collective-plan.js';
const plan=createCollectivePlan({id:'opening',side:0,half:1,turn:2,objective:'open-lane',primary:0,tasks:[{id:'open',actor:1,role:'opener',dependsOn:[],conditions:[],destination:null,resource:null,actionKind:'block',target:16},{id:'advance',actor:0,role:'carrier',dependsOn:['open'],conditions:[{kind:'cell-free',cell:20}],destination:20,resource:null,actionKind:'move'}]});
const view={side:0,match:{half:1,turns:[2,1]},players:[{id:0,side:0,cell:10,status:'standing',activated:false},{id:1,side:0,cell:11,status:'standing',activated:false},{id:16,side:1,cell:20,status:'standing'}],used:[],ball:{kind:'held',player:0},activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false};
test('opening task rejects wrong action or target',()=>{
 const p=refreshCollectivePlan(plan,view);
 assert.throws(()=>recordCollectiveTask(p,'open',{kind:'block',player:1,resource:null,target:17},true));
 assert.throws(()=>recordCollectiveTask(p,'open',{kind:'move',player:1,resource:null},true));
});
test('carrier waits until obstacle actually leaves lane',()=>{
 const p=recordCollectiveTask(refreshCollectivePlan(plan,view),'open',{kind:'block',player:1,resource:null,target:16},true);
 assert.equal(refreshCollectivePlan(p,view).tasks[1].state,'pending');
 assert.equal(refreshCollectivePlan(p,{...view,players:view.players.map(q=>q.id===16?{...q,cell:21}:q)}).tasks[1].state,'ready');
});
