import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cell,SKILLS} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {findPaths,SearchBudget} from '../dist/ai/paths.js';
import {search} from '../dist/ai/search.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const tactic=createTacticalContext(catalog.tactics.find(t=>t.id==='off_balanced'));
function view(side=0){
 const x=side===0?10:15,dir=side===0?1:-1,id=side*16;
 return {side,attackX:side===0?25:0,weather:'nice',ball:{kind:'loose',cell:cell(x+dir,7)},players:[{id,side,cell:cell(x,7),status:'standing',spent:0,activated:false,dodgeUsed:false,leapUsed:false,player:{id:String(id),profile:{ma:6,st:3,ag:3,av:8,skills:[SKILLS.SureHands]}}}],activation:null,used:['blitz','foul'],bonus:false,bonusEligible:[],blocked:false,turnover:false,match:{half:1,turns:[1,1],score:[0,0],tactic}};
}
test('recovery paths explore forward regulation movement in both directions',()=>{
 for(const side of [0,1]){
  const v=view(side),b=new SearchBudget(60),r=findPaths(v,side*16,b);
  const x=v.ball.cell%26,dir=side===0?1:-1;
  assert.ok(r.paths.some(p=>p.hasBall&&p.spent<=6&&(p.destination%26-x)*dir>=3));
  assert.ok(r.paths.every(p=>p.spent<=8&&p.success>=0&&p.success<=1));
  assert.ok(b.used<=60);
  assert.deepEqual(r,findPaths(v,side*16,new SearchBudget(60)));
 }
});
test('local recovery search preserves legacy exploration',()=>{
 for(const side of [0,1]){
  const v=view(side);
  assert.deepEqual(findPaths(v,side*16,new SearchBudget(60),false,'local'),findPaths({...v,match:undefined},side*16,new SearchBudget(60),false,'local'));
 }
});
test('recovery diagnostics report planned progress and probability',()=>{
 for(const side of [0,1]){
  const v=view(side),b=new SearchBudget(250),r=search('A',v,b),q=r.recovery;
  assert.ok(q.candidates>0&&q.bestForward>=3);
  assert.equal(q.selected,true);
  assert.equal(r.decision.kind,'move');
  assert.equal(q.selectedNet,Math.abs(v.ball.cell%26-v.attackX)-Math.abs(r.decision.path.destination%26-v.attackX));
  assert.equal(q.selectedSuccess,r.decision.path.success);
  assert.ok(b.used<=250);
 }
});
test('recovery diagnostics exclude held balls and bonus turns',()=>{
 const v=view();
 assert.equal(search('A',{...v,ball:{kind:'held',player:0}},new SearchBudget(250)).recovery,undefined);
 assert.equal(search('A',{...v,bonus:true},new SearchBudget(250)).recovery,undefined);
});
