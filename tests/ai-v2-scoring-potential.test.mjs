import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {TacticalSnapshotSession} from '../dist/ai/v2/tactical-snapshot.js';
import {scoringPotential} from '../dist/ai/v2/scoring-potential.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,dodgeUsed:false,leapUsed:false,player:{profile:{ma:6,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,ball:{kind:'held',player:0},players:[unit(0,0,23,7),unit(1,0,24,9),unit(16,1,10,7)],match:{half:1,turnsPerHalf:8,turns:[7,7],score:[0,0]},blocked:false,closed:false,landing:false,scorer:null,turnover:false,bonus:false,bonusEligible:[],activation:null,used:[],blitzDone:false,teamRerollAvailable:false,weather:'nice'});
test('geometric horizon is distinct from searched scoring routes',()=>{
 const v=view(),f=scoringPotential(v).teams[0];
 assert.equal(f.carrierHorizon,1);assert.equal(f.bestScoreRoute,null);assert.equal(f.coverage,'unavailable');
 v.players[0].activated=true;assert.equal(scoringPotential(v).teams[0].carrierHorizon,2);
});
test('conditional scoring route and zero-budget uncertainty',()=>{
 const v=view(),before=JSON.stringify(v);
 const f=scoringPotential(v,new TacticalSnapshotSession(v,new SearchBudget(10000)).snapshot(v.players[0].cell)).teams[0];
 assert.equal(f.bestScoreRoute,1);assert.ok(f.scoringRouteCount>0);
 const partial=scoringPotential(v,new TacticalSnapshotSession(v,new SearchBudget(0)).snapshot(v.players[0].cell)).teams[0];
 assert.equal(partial.bestScoreRoute,null);assert.equal(partial.coverage,'partial');
 assert.equal(JSON.stringify(v),before);
});
test('opponent possession evaluated toward opposite goal',()=>{
 const v=view();v.ball={kind:'held',player:16};
 const f=scoringPotential(v);assert.equal(f.teams[0].carrierHorizon,null);assert.equal(f.teams[1].carrierDistance,10);assert.equal(f.teams[1].carrierHorizon,2);
});
