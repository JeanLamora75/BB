import test from 'node:test';
import assert from 'node:assert/strict';
import {createCollectivePlan,abandonCollectivePlan} from '../dist/ai/v2/collective-plan.js';
import {buildCollectiveReservations,assessReservationConflict} from '../dist/ai/v2/collective-reservations.js';
const view=()=>({side:0,match:{half:1,turns:[2,1]},players:[0,1].map(id=>({id,side:0,cell:id+10,status:'standing',activated:false})),used:[],ball:{kind:'held',player:0},activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false});
const plan=(id,actor,destination=20)=>createCollectivePlan({id,side:0,half:1,turn:2,objective:'open-lane',primary:actor,tasks:[{id:'task',actor,role:'opener',dependsOn:[],conditions:[],destination,resource:'blitz'}]});
test('actor, cell, corridor and resource conflicts are reported',()=>{
 const r=buildCollectiveReservations(view(),[plan('a',0),plan('b',0,21)],[{plan:'b',task:'task',cells:[20]}]);
 assert.deepEqual(new Set(r.conflicts.map(c=>c.requested.key.kind)),new Set(['actor','resource','corridor']));
});
test('abandonment, turnover and resource consumption release reservations',()=>{
 const p=plan('a',0);
 assert.equal(buildCollectiveReservations(view(),[abandonCollectivePlan(p,'obsolete')]).reservations.length,0);
 assert.equal(buildCollectiveReservations({...view(),turnover:true},[p]).reservations.length,0);
 assert.equal(buildCollectiveReservations({...view(),used:['blitz']},[p]).reservations.length,0);
});
test('end turn remains available despite reservations',()=>{
 const v=view(),r=buildCollectiveReservations(v,[plan('a',0)]);
 assert.equal(assessReservationConflict(v,{kind:'end-turn',reason:'choice'},r.reservations).status,'clear');
});
