import test from 'node:test';
import assert from 'node:assert/strict';
import {createCollectivePlan,refreshCollectivePlan,recordCollectiveTask} from '../dist/ai/v2/collective-plan.js';
const task=(id,actor,dependsOn=[])=>({id,actor,role:'opener',dependsOn,conditions:[],destination:null,resource:null});
const plan=()=>({id:'lane',side:0,half:1,turn:2,objective:'open-lane',primary:1,tasks:[task('support',0),task('advance',1,['support'])]});
const view=()=>({side:0,match:{half:1,turns:[2,1]},players:[0,1].map(id=>({id,side:0,cell:id+10,status:'standing',activated:false})),used:[],ball:{kind:'held',player:1},activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false});
const action={kind:'move',player:0,resource:null,path:{destination:20}};
test('dependency unlocks only after observed success',()=>{
 let p=refreshCollectivePlan(createCollectivePlan(plan()),view());
 assert.deepEqual(p.tasks.map(t=>t.state),['ready','pending']);
 p=recordCollectiveTask(p,'support',action,true);
 p=refreshCollectivePlan(p,view());
 assert.deepEqual(p.tasks.map(t=>t.state),['completed','ready']);
});
test('failed dependency cancels dependent task',()=>{
 let p=refreshCollectivePlan(createCollectivePlan(plan()),view());
 p=refreshCollectivePlan(recordCollectiveTask(p,'support',action,false),view());
 assert.equal(p.state,'abandoned');assert.equal(p.tasks[1].state,'cancelled');
});
test('turnover and turn change abandon plan',()=>{
 for(const v of [{...view(),turnover:true},{...view(),match:{half:1,turns:[3,2]}}]){
  assert.equal(refreshCollectivePlan(createCollectivePlan(plan()),v).state,'abandoned');
 }
});
test('cyclic dependencies and duplicate actors rejected',()=>{
 assert.throws(()=>createCollectivePlan({...plan(),tasks:[task('a',0,['b']),task('b',1,['a'])]}));
 assert.throws(()=>createCollectivePlan({...plan(),primary:0,tasks:[task('a',0),task('b',0)]}));
});
