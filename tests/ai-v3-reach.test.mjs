import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReach,buildDecisionReach,reachAt,blitzApproach} from '../dist/ai/v3/reach.js';
const unit=(id,side,cell,status='standing',activated=false)=>({id,side,cell,status,activated,spent:0,player:{profile:{ma:3,st:3,ag:3,skills:[]}}});
const view=()=>({side:0,attackX:25,weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,142),unit(1,1,143),unit(2,0,250,'prone'),unit(3,0,300,'standing',true)],activation:null,used:[],bonus:false,bonusEligible:[],blocked:false,closed:false,landing:false,scorer:null,turnover:false});
test('V3 reach covers every eligible actor without mutating view',()=>{
 const v=view(),before=JSON.stringify(v),maps=buildDecisionReach(v);
 assert.deepEqual([...maps.keys()],[0,2]);
 assert.ok(maps.get(0).paths.some(p=>p.destination===142&&p.spent===0));
 assert.ok(maps.get(2).paths.some(p=>p.destination===250&&p.spent===3&&p.steps[0].kind==='stand'));
 for(const p of maps.get(0).paths){assert.ok(p.spent<=5);assert.ok(p.success>0&&p.success<=1);assert.notEqual(p.destination,143);}
 assert.equal(JSON.stringify(v),before);
 assert.deepEqual(buildReach(v,0),buildReach(v,0));
});
test('V3 reach retains only nondominated labels for identical resource state',()=>{
 const {paths}=buildReach(view(),0);
 for(const a of paths)for(const b of paths){
  if(a===b||a.destination!==b.destination||a.hasBall!==b.hasBall||a.leapUsed!==b.leapUsed||a.dodgeCredit!==b.dodgeCredit)continue;
  assert.ok(!(a.spent<=b.spent&&a.success>=b.success));
 }
});

test('V3 retains a short risky route and a longer safer route',()=>{
 const v={...view(),ball:{kind:'held',player:0},players:[unit(0,0,132),unit(1,1,160)]};
 const map=buildReach(v,0);
 const tradeoff=map.paths.some(a=>reachAt(map,a.destination).some(b=>a.spent<b.spent&&a.success<b.success&&a.hasBall===b.hasBall&&a.leapUsed===b.leapUsed&&a.dodgeCredit===b.dodgeCredit));
 assert.ok(tradeoff);
});
test('V3 blitz requires a remaining movement point and includes terminal GFI',()=>{
 const v=view(),base=reachAt(buildReach(v,0),142).find(p=>p.spent===0);
 assert.ok(base);
 assert.deepEqual(blitzApproach(v,base,1),{cost:1,gfi:null,success:1});
 assert.deepEqual(blitzApproach(v,{...base,spent:3},1),{cost:4,gfi:2,success:5/6});
 assert.equal(blitzApproach(v,{...base,spent:5},1),null);
 assert.equal(blitzApproach({...v,used:['blitz']},base,1),null);
 assert.equal(blitzApproach({...v,weather:'blizzard'},{...base,spent:3},1).gfi,3);
});
