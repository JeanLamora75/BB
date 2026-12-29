import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {TacticalSnapshotSession} from '../dist/ai/v2/tactical-snapshot.js';
import {generateDestinations} from '../dist/ai/v2/destinations.js';
const unit=(id,x,y)=>({id,side:0,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players:[unit(0,22,7),unit(1,15,2)]});
test('destinations retain full paths, every actor and all directions',()=>{
 const v=view(),before=JSON.stringify(v),s=new TacticalSnapshotSession(v,new SearchBudget(10000)).snapshot(v.players[0].cell);
 const d=generateDestinations(v,s);
 for(const role of ['touchdown','advance','lateral','retreat'])assert.ok(d.candidates.some(c=>c.player===0&&c.roles.includes(role)));
 assert.ok(d.candidates.some(c=>c.player===1&&c.path.steps.length>1));
 assert.ok(d.candidates.every(c=>c.path.destination===c.at&&c.path.player===c.player));
 assert.equal(JSON.stringify(v),before);
});
test('budget exhaustion does not invent destinations',()=>{
 const v=view(),s=new TacticalSnapshotSession(v,new SearchBudget(0)).snapshot(null),d=generateDestinations(v,s);
 assert.equal(d.candidates.length,0);assert.equal(d.truncated,true);assert.ok(d.unknownCells>0);
});

test('assigned destination is scanned before alternatives under limited checks',()=>{
 const v=view();
 v.ball={kind:'held',player:2};
 v.players.push({...unit(2,20,7),side:1});
 const target=cell(16,2);
 const s=new TacticalSnapshotSession(v,new SearchBudget(10000),undefined,new Map([[1,[target]]])).snapshot(v.players[2].cell);
 const ledger={take:()=>false};
 let checks=1;
 ledger.take=()=>checks>0?(checks--,true):false;
 const d=generateDestinations(v,s,ledger);
 assert.equal(d.candidates.length,1);
 assert.equal(d.candidates[0].player,1);
 assert.equal(d.candidates[0].at,target);
 assert.equal(d.truncated,true);
});

test('two assigned actors receive a scan before additional mission path variants',()=>{
 const v=view();
 v.ball={kind:'held',player:2};
 v.players.push({...unit(2,20,7),side:1});
 const targets=[cell(23,7),cell(16,2)];
 const missions=targets.map((at,player)=>({player,targets:[at]}));
 const base=new TacticalSnapshotSession(v,new SearchBudget(10000)).snapshot(v.players[2].cell);
 const players=targets.map((at,player)=>{
  const path={player,destination:at,spent:1,success:1,hasBall:false,steps:[{kind:'step',to:at}]};
  return {player,exhausted:false,cells:[{at,status:'reachable',theoretical:true,paths:[{...path,success:.8},path]}]};
 });
 const snapshot={...base,missions,own:{...base.own,players}};
 let checks=2;
 const d=generateDestinations(v,snapshot,{take:()=>checks>0?(checks--,true):false});
 assert.deepEqual(d.candidates.map(c=>[c.player,c.path.success]),[[0,1],[1,1]]);
 assert.equal(d.truncated,true);
 const full=generateDestinations(v,snapshot);
 assert.equal(full.candidates.length,4);
});
