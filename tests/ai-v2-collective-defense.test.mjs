import test from 'node:test';
import assert from 'node:assert/strict';
import {generateCollectiveDefense} from '../dist/ai/v2/collective-defense.js';
import {createCollectivePlan,refreshCollectivePlan,recordCollectiveTask} from '../dist/ai/v2/collective-plan.js';
const view={side:0,match:{half:1,turns:[2,1]},players:[{id:0,side:0,cell:10,status:'standing',activated:false},{id:1,side:0,cell:11,status:'standing',activated:false},{id:16,side:1,cell:20,status:'standing'}],used:[],ball:{kind:'held',player:16},activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false};
test('recovery waits for actual loose ball after dislodging action',()=>{
 const plan=createCollectivePlan({id:'recover',side:0,half:1,turn:2,objective:'recover',primary:0,tasks:[{id:'hit',actor:0,role:'pressure',dependsOn:[],conditions:[],destination:null,resource:'blitz',actionKind:'blitz',target:16},{id:'pickup',actor:1,role:'recovery',dependsOn:['hit'],conditions:[{kind:'ball-loose'}],destination:null,resource:null,actionKind:'move'}]});
 const p=recordCollectiveTask(refreshCollectivePlan(plan,view),'hit',{kind:'blitz',player:0,resource:'blitz',target:16},true);
 assert.equal(refreshCollectivePlan(p,view).tasks[1].state,'pending');
 assert.equal(refreshCollectivePlan(p,{...view,ball:{kind:'loose',cell:21}}).tasks[1].state,'ready');
 assert.equal(refreshCollectivePlan(p,{...view,turnover:true}).state,'abandoned');
});
test('defensive generator excludes own possession and invalid limits',()=>{
 assert.equal(generateCollectiveDefense({...view,ball:{kind:'held',player:0}},[],[]).candidates.length,0);
 assert.equal(generateCollectiveDefense(view,[],[],0,0).examined,0);
 assert.throws(()=>generateCollectiveDefense(view,[],[],64,-1));
});
