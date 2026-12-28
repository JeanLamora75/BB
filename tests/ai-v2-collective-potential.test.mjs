import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {collectivePotential} from '../dist/ai/v2/collective-potential.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:6,st:3,ag:3,skills:[]}}});
const view=()=>({side:0,attackX:25,ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,0,11,7),unit(16,1,12,7)],blocked:false,closed:false,landing:false,scorer:null,turnover:false,bonus:false,activation:null,used:['pass'],teamRerollAvailable:true,weather:'nice'});
test('local balance, receiver geometry and resources without invented reach',()=>{
 const v=view(),before=JSON.stringify(v),f=collectivePotential(v,null,[1,0]);
 assert.equal(f.teams[0].numericalBalance,1);
 assert.equal(f.teams[1].numericalBalance,-1);
 assert.equal(f.teams[0].local[0].balance,1);
 assert.equal(f.teams[0].receivers[0].depthGain,1);
 assert.equal(f.teams[0].receivers[0].handoffAdjacent,true);
 assert.equal(f.teams[0].resources.pass,false);
 assert.equal(f.teams[1].resources,null);
 assert.equal(f.teams[0].mobility,null);
 assert.equal(JSON.stringify(v),before);
});
test('partial mobility counts distinct destinations, not paths or activations',()=>{
 const v=view(),at=cell(10,8);
 const reach={truncated:true,players:[{player:0,cells:[{at,status:'reachable',paths:[{success:1},{success:.5}]},{at:cell(10,9),status:'unknown',paths:[]}]}]};
 const f=collectivePotential(v,{own:reach,threat:{reach:null}}).teams[0];
 assert.equal(f.mobilityCoverage,'partial');
 assert.equal(f.mobility[0].destinations,1);
 assert.equal(f.mobility[0].certainDestinations,1);
 assert.equal(f.mobility[0].unknownCells,1);
});
