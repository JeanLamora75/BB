import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {possessionPotential} from '../dist/ai/v2/possession-potential.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:6,st:3,ag:3,skills:[]}}});
const view=()=>({side:0,attackX:25,ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,0,9,7),unit(16,1,11,7)],blocked:false,closed:false,landing:false,scorer:null,turnover:false,bonus:false,activation:null,used:[],weather:'nice'});
test('direct opponent exposure and unavailable blitz search remain distinct',()=>{
 const v=view(),before=JSON.stringify(v),f=possessionPotential(v);
 assert.equal(f.teams[0].possession,'own');assert.deepEqual(f.teams[0].adjacentStanding,[1]);
 assert.equal(f.teams[1].directBlocks.length,1);assert.ok(f.teams[1].bestDirectKnockdown>0);
 assert.equal(f.teams[1].blitzCoverage,'unavailable');assert.equal(f.teams[1].bestBlitzKnockdown,null);
 assert.equal(JSON.stringify(v),before);
});
test('loose ball recovery is conditional and unknown coverage is explicit',()=>{
 const v=view();v.ball={kind:'loose',cell:cell(10,8)};
 const path={player:0,hasBall:true,success:2/3};
 const reach={players:[{player:0,cells:[{paths:[path]}]}],truncated:true};
 const f=possessionPotential(v,{own:reach,threat:{reach:null,context:'unavailable',blitzes:[]}});
 assert.equal(f.teams[0].bestRecoveryRoute,2/3);assert.equal(f.teams[0].recoveryCoverage,'partial');
 assert.equal(f.teams[1].bestRecoveryRoute,null);assert.equal(f.teams[1].recoveryCoverage,'unavailable');
});
