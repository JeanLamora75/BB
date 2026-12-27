import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cell,SKILLS} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {immediateScoringCarrier,candidates} from '../dist/ai/policy-a.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {search} from '../dist/ai/search.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const tactic=createTacticalContext(catalog.tactics.find(t=>t.id==='off_balanced'));
function view(distance=2,side=0,skills=[]){
 const attackX=side===0?25:0,id=side*16;
 return {side,attackX,weather:'nice',ball:{kind:'held',player:id},players:[{id,side,cell:cell(side===0?25-distance:distance,7),status:'standing',spent:0,activated:false,dodgeUsed:false,leapUsed:false,player:{id:String(id),profile:{ma:6,st:3,ag:3,av:8,skills}}}],activation:null,used:['blitz','foul'],bonus:false,bonusEligible:[],blocked:false,turnover:false,match:{half:1,turns:[1,1],score:[0,0],tactic}};
}
test('scoring range respects movement sprint and direction',()=>{
 for(const side of [0,1]){
  assert.equal(immediateScoringCarrier(view(8,side)),side*16);
  assert.equal(immediateScoringCarrier(view(9,side)),null);
  assert.equal(immediateScoringCarrier(view(9,side,[SKILLS.Sprint])),side*16);
  const prone=view(6,side);prone.players[0].status='prone';
  assert.equal(immediateScoringCarrier(prone),null);
 }
});
test('scoring detection excludes unavailable carriers and legacy context',()=>{
 const v=view();
 assert.equal(immediateScoringCarrier({...v,bonus:true}),null);
 assert.equal(immediateScoringCarrier({...v,match:undefined}),null);
 assert.equal(immediateScoringCarrier({...v,ball:{kind:'loose',cell:cell(23,7)}}),null);
 v.players[0].activated=true;assert.equal(immediateScoringCarrier(v),null);
});
test('certain immediate scoring route is selected once in both directions',()=>{
 for(const side of [0,1]){
  const v=view(2,side),budget=new SearchBudget(250);
  const choices=candidates(v,budget),first=choices[0];
  assert.equal(first.kind,'move');assert.equal(first.path.success,1);
  assert.equal(first.path.destination%26,v.attackX);
  assert.equal(choices.filter(d=>d.kind==='move'&&d.path.hasBall&&d.path.destination%26===v.attackX).length,1);
  assert.ok(budget.used<=250);
  assert.deepEqual(choices,candidates(v,new SearchBudget(250)));
 }
});
test('level A exposes scoring diagnostics without exceeding budget',()=>{
 const budget=new SearchBudget(250),report=search('A',view(),budget);
 assert.deepEqual(report.scoring,{inRange:true,found:true,selected:true,bestSuccess:1});
 assert.ok(budget.used<=250);
 const far=search('A',view(12),new SearchBudget(250));
 assert.deepEqual(far.scoring,{inRange:false,found:false,selected:false,bestSuccess:null});
});
