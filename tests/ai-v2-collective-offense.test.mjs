import test from 'node:test';
import assert from 'node:assert/strict';
import {createCollectivePlan,refreshCollectivePlan,recordCollectiveTask} from '../dist/ai/v2/collective-plan.js';
import {generateCollectiveOffense} from '../dist/ai/v2/collective-offense.js';
const view={side:0,match:{half:1,turns:[2,1]},players:[{id:0,side:0,cell:10,status:'standing',activated:false},{id:1,side:0,cell:11,status:'standing',activated:false}],used:[],ball:{kind:'held',player:0},activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false};
const plan=createCollectivePlan({id:'mobile',side:0,half:1,turn:2,objective:'protect',primary:0,tasks:[{id:'advance',actor:0,role:'carrier',dependsOn:[],conditions:[],destination:20,resource:null,actionKind:'move'},{id:'protect',actor:1,role:'protector',dependsOn:['advance'],conditions:[{kind:'ball-held',player:0},{kind:'actor-at',player:0,cell:20}],destination:21,resource:null,actionKind:'move'}]});
test('protection waits for actual carrier position and possession',()=>{
 const p=recordCollectiveTask(refreshCollectivePlan(plan,view),'advance',{kind:'move',player:0,resource:null,path:{destination:20}},true);
 assert.equal(refreshCollectivePlan(p,view).tasks[1].state,'pending');
 const moved={...view,players:view.players.map(q=>q.id===0?{...q,cell:20,activated:true}:q)};
 assert.equal(refreshCollectivePlan(p,moved).tasks[1].state,'ready');
 assert.equal(refreshCollectivePlan(p,{...moved,ball:{kind:'loose',cell:20}}).tasks[1].state,'pending');
});
test('no offensive plan without possession or during turnover',()=>{
 assert.equal(generateCollectiveOffense({...view,ball:{kind:'loose',cell:20}},[]).candidates.length,0);
 assert.equal(generateCollectiveOffense({...view,turnover:true},[]).candidates.length,0);
 assert.throws(()=>generateCollectiveOffense(view,[],-1));
});
