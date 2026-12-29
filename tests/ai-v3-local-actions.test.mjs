import test from 'node:test';
import assert from 'node:assert/strict';
import {generateLocalActions,revalidateLocalAction} from '../dist/ai/v3/local-actions.js';
const unit=(id,side,cell,status='standing',activated=false,ma=6,st=3)=>({id,side,cell,status,activated,spent:0,player:{profile:{ma,st,ag:3,skills:[]}}});
const view=(overrides={})=>({side:0,attackX:25,weather:'nice',ball:{kind:'held',player:0},players:[unit(9,0,194),unit(0,0,142,'standing',false,6,4),unit(1,1,143),unit(10,1,195),unit(3,0,220,'prone'),unit(4,0,221,'prone',false,2),unit(5,0,300,'standing',true),unit(6,1,141,'prone')],activation:null,used:[],bonus:false,bonusEligible:[],blocked:false,closed:false,landing:false,scorer:null,turnover:false,...overrides});
test('V3 local coverage independent of paths and states',()=>{
 const v=view(),before=JSON.stringify(v),r=generateLocalActions(v);
 assert.deepEqual(r.diagnostics.actors,[0,3,4,9]);
 assert.equal(r.diagnostics.pathExpansions,0);
 assert.equal(r.diagnostics.projectedStates,0);
 assert.equal(r.diagnostics.unsupportedStand,1);
 assert.ok(r.actions.some(a=>a.kind==='block'&&a.actor===0&&a.target===1&&a.plan.dice===2));
 assert.ok(r.actions.some(a=>a.kind==='block'&&a.actor===9&&a.target===10));
 assert.ok(r.actions.some(a=>a.kind==='stand'&&a.actor===3));
 assert.ok(!r.actions.some(a=>a.actor===5||(a.kind==='block'||a.kind==='blitz')&&a.target===6||a.actor===4));
 assert.equal(JSON.stringify(v),before);
 assert.deepEqual(generateLocalActions({...v,players:[...v.players].reverse()}),r);
});
test('V3 local resources and phase boundaries',()=>{
 const r=generateLocalActions(view({used:['blitz']}));
 assert.ok(!r.actions.some(a=>a.kind==='blitz'));
 assert.ok(r.actions.some(a=>a.kind==='block'));
 assert.ok(generateLocalActions(view()).actions.some(a=>a.kind==='blitz'&&a.cost===1));
 assert.deepEqual(generateLocalActions(view({turnover:true})).actions,[{kind:'end-turn',reason:'turnover'}]);
 for(const [patch,phase] of [[{blocked:true},'blocked'],[{activation:{id:0,action:'move'}},'activation-open'],[{bonus:true},'special-phase']]){
  const result=generateLocalActions(view(patch));
  assert.equal(result.diagnostics.phase,phase);assert.equal(result.actions.length,0);
 }
});

test('V3 local transfers and fouls respect collective resources',()=>{
 const v=view({players:[unit(0,0,142),unit(2,0,143,'standing',true),unit(3,1,141,'prone')]});
 const r=generateLocalActions(v);
 for(const kind of ['pass','handoff','foul'])assert.ok(r.actions.some(a=>a.kind===kind&&a.actor===0));
 const used=generateLocalActions({...v,used:['pass','handoff','foul']});
 assert.ok(!used.actions.some(a=>['pass','handoff','foul'].includes(a.kind)));
 const loose=generateLocalActions({...v,ball:{kind:'loose',cell:142}});
 assert.ok(!loose.actions.some(a=>a.kind==='pass'||a.kind==='handoff'));
});

test('V3 revalidation rejects stale actions instead of ending the turn',()=>{
 const v=view(),candidate=generateLocalActions(v).actions.find(a=>a.kind==='block'&&a.actor===0&&a.target===1);
 assert.ok(candidate);
 assert.deepEqual(revalidateLocalAction(v,candidate),candidate);
 assert.equal(revalidateLocalAction({...v,players:v.players.map(p=>p.id===0?{...p,activated:true}:p)},candidate),null);
 assert.equal(revalidateLocalAction({...v,turnover:true},candidate),null);
});
