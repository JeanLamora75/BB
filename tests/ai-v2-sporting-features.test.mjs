import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,coords} from '../dist/index.js';
import {sportingFeatures} from '../dist/ai/v2/sporting-features.js';
const unit=(id,side,x,y,status='standing')=>({id,side,cell:cell(x,y),status,activated:false,player:{profile:{ma:6}}});
const view=()=>({side:0,attackX:25,ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,0,9,7,'prone'),unit(16,1,13,7)],match:{half:1,turnsPerHalf:8,turns:[3,2],score:[1,0]},blocked:false,closed:false,scorer:null,turnover:false,bonus:false,activation:null,teamRerollAvailable:true});
test('camp-indexed context, possession and unknown opponent resources',()=>{
 const v=view(),before=JSON.stringify(v),f=sportingFeatures(v);
 assert.equal(f.teams[0].ballDistanceToGoal,15);assert.equal(f.teams[1].ballDistanceToGoal,10);
 // The active, unfinished turn is still available for sporting decisions.
 assert.equal(f.teams[0].turnsRemaining,6);assert.equal(f.teams[1].turnsRemaining,6);
 assert.equal(sportingFeatures({...v,turnover:true}).teams[0].turnsRemaining,5);
 assert.equal(f.teams[0].possession,'own');assert.equal(f.teams[1].possession,'opponent');
 assert.equal(f.teams[0].prone,1);assert.equal(f.teams[1].eligibleNow,null);
 assert.equal(f.teams[1].teamRerollAvailable,null);assert.equal(f.teams[0].reachTruncated,null);
 assert.equal(JSON.stringify(v),before);
});
test('mirror preserves sporting distances and camp exchange preserves team features',()=>{
 const v=view(),f=sportingFeatures(v);
 const mirror=sportingFeatures({...v,attackX:0,players:v.players.map(p=>{const [x,y]=coords(p.cell);return {...p,cell:cell(25-x,y)}})});
 for(const s of [0,1])assert.deepEqual(mirror.teams[s].players,f.teams[s].players);
 const swap=sportingFeatures({...v,side:1,players:v.players.map(p=>({...p,side:1-p.side})),match:{...v.match,turns:[2,3],score:[0,1]}});
 assert.deepEqual(swap.teams[1],{...f.teams[0],side:1});
});
test('missing match context is not zero and loose ball is not possession',()=>{
 const v=view();delete v.match;v.ball={kind:'loose',cell:cell(12,7)};
 const f=sportingFeatures(v);assert.equal(f.half,null);assert.equal(f.teams[0].score,null);assert.equal(f.teams[0].turnsRemaining,null);assert.equal(f.teams[1].possession,'loose');
});
