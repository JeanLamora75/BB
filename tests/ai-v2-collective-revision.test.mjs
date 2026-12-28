import test from 'node:test';
import assert from 'node:assert/strict';
import {createCollectivePlan} from '../dist/ai/v2/collective-plan.js';
import {reviseCollectivePlans,startTurnObservation,observeActivation,participation} from '../dist/ai/v2/collective-revision.js';
import {buildCollectiveDecision} from '../dist/ai/v2/collective-budget.js';
const view={side:0,attackX:25,match:{half:1,turns:[2,1]},players:[{id:0,side:0,cell:10,status:'standing',activated:false},{id:1,side:0,cell:11,status:'standing',activated:false}],used:[],ball:{kind:'held',player:0},activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false};
const plan=createCollectivePlan({id:'protect',side:0,half:1,turn:2,objective:'protect',primary:1,tasks:[{id:'support',actor:1,role:'protector',dependsOn:[],conditions:[],destination:20,resource:null,actionKind:'move'}]});
const end={kind:'end-turn',reason:'choice'};
test('lost possession releases offensive reservations without removing end turn',()=>{
 const r=reviseCollectivePlans({...view,ball:{kind:'loose',cell:10}},[plan],[end]);
 assert.equal(r.registry.plans[0].state,'abandoned');
 assert.equal(r.registry.reservations.length,0);assert.deepEqual(r.direct,[end]);
});
test('participation counts distinct activations, not artificial usefulness',()=>{
 const o=startTurnObservation(view);
 const after={...view,players:view.players.map(p=>p.id===1?{...p,activated:true}:p)};
 const next=observeActivation(o,after,1,false);
 assert.equal(participation(next).ratio,.5);assert.equal(participation(next).usefulRatio,0);
 assert.equal(observeActivation(next,after,1,true),next);
 assert.equal(observeActivation(next,{...after,turnover:true},0,false).interrupted,true);
});
test('zero collective budget retains direct end turn',()=>{
 const r=buildCollectiveDecision(view,[],[],[end],[plan],{plans:0,entries:0,combat:0,pairs:0,coordinated:0});
 assert.deepEqual(r.decision.direct,[end]);assert.equal(r.decision.coordinated.length,0);
});
