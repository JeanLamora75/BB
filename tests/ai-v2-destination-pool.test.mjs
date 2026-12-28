import test from 'node:test';
import assert from 'node:assert/strict';
import {diversifyDestinations} from '../dist/ai/v2/destination-pool.js';
const c=(player,at,progress,success=1,roles=['reposition'],hasBall=false)=>({player,at,progress,roles,path:{player,destination:at,spent:1,success,hasBall,steps:[{kind:'step',to:at}]},enemyZones:0,localBalance:0,source:'reach-map',searchTruncated:false});
test('actor fairness and duplicate elimination',()=>{
 const a=c(0,10,1),b=c(0,11,1),d=c(1,20,-1);
 const r=diversifyDestinations([a,a,b,d],2);
 assert.equal(r.duplicates,1);assert.equal(r.omitted,1);assert.equal(r.actorsSelected,2);
});
test('scoring option survives small budget and risk/direction families survive larger budget',()=>{
 const td=c(2,25,3,.4,['touchdown'],true),a=c(2,22,1,1,['advance'],true),b=c(2,20,-1,1,['retreat'],true),d=c(2,23,2,.5,['advance'],true);
 assert.equal(diversifyDestinations([a,b,d,td],1).selected[0],td);
 assert.equal(diversifyDestinations([a,b,d,td],4).selected.length,4);
 assert.equal(diversifyDestinations([a,b,d,td],0).omitted,4);
 assert.throws(()=>diversifyDestinations([a],-1));
});
test('distinct paths to same cell are not collapsed',()=>{
 const a=c(0,10,1),b={...a,path:{...a.path,spent:2,steps:[{kind:'step',to:9},{kind:'step',to:10}]}};
 assert.equal(diversifyDestinations([a,b],2).unique,2);
});
