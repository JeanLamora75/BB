import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {classifySupportDestinations} from '../dist/ai/v2/support-destinations.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,blocked:false,turnover:false,bonus:false,activation:null,ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,0,11,7),unit(2,0,15,7),unit(3,1,16,7),unit(4,0,15,9)]});
const candidate=(player,x,y)=>({player,at:cell(x,y),path:{player,destination:cell(x,y),steps:[{kind:'step',to:cell(x,y)}],spent:1,success:1,hasBall:false},roles:['reposition'],progress:0,enemyZones:0,localBalance:0,source:'reach-map',searchTruncated:false});
const classify=(v,...candidates)=>classifySupportDestinations(v,{side:0,candidates,truncated:false,unknownCells:0});
test('legal block improvement is distinct from geometric marking',()=>{
 const v=view(),before=JSON.stringify(v),d=classify(v,candidate(4,16,8))[0];
 assert.ok(d.roles.includes('improve-block'));
 assert.ok(d.blockChanges.some(c=>c.attacker===2&&c.target===3&&c.before===1&&c.after===2));
 assert.equal(JSON.stringify(v),before);
});
test('vacating forward square is a clearance hint, not proof of carrier path',()=>{
 const d=classify(view(),candidate(1,10,8))[0];
 assert.ok(d.roles.includes('clear-carrier-lane'));
 assert.equal(d.clearedForwardCell,cell(11,7));
});
test('already activated blocker is not credited with future block improvement',()=>{
 const v=view();v.players[2].activated=true;
 const d=classify(v,candidate(4,16,8))[0];
 assert.ok(d.roles.includes('mark-obstacle'));
 assert.ok(!d.roles.includes('improve-block'));
});
