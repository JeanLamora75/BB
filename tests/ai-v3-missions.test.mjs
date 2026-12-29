import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {assignReferenceMissions} from '../dist/ai/v3/missions.js';
const at=cell(10,7),corner=cell(9,6);
const unit=(id,side,c)=>({id,side,cell:c,status:'standing',activated:false,player:{profile:{ma:6,skills:[]}}});
const path=(player,destination,success,hasBall=false)=>({player,destination,success,hasBall,spent:1,steps:[],leapUsed:false,dodgeCredit:false});
const v={side:0,attackX:25,ball:{kind:'loose',cell:at},players:[unit(0,0,cell(8,7)),unit(1,0,cell(8,8)),unit(2,0,corner)],activation:null,blocked:false,turnover:false,bonus:false,bonusEligible:[]};
test('V3 reserves best pickup and existing protection without changing reach maps',()=>{
 const maps=new Map([[0,{player:0,paths:[path(0,at,.7,true)],expanded:1}],[1,{player:1,paths:[path(1,at,.9,true)],expanded:1}]]);
 const before=JSON.stringify([...maps]),missions=assignReferenceMissions(v,maps);
 assert.equal(missions.find(m=>m.role==='pickup').actor,1);
 assert.ok(missions.some(m=>m.role==='protect'&&m.actor===2&&m.destination===corner));
 assert.ok(missions.every(m=>m.exceptions.includes('block')));
 assert.equal(new Set(missions.map(m=>m.actor)).size,missions.length);
 assert.equal(JSON.stringify([...maps]),before);
});
