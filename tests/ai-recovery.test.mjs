import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cell,SKILLS} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {findPaths,SearchBudget} from '../dist/ai/paths.js';
import {contextualTurnoverCost,evaluatePath} from '../dist/ai/evaluation.js';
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

test('turnover cost reflects remaining eligible teammates and preserves legacy context',()=>{
 const v=view();
 assert.equal(contextualTurnoverCost(v,0),.8);
 for(let id=1;id<=10;id++)v.players.push({...v.players[0],id,cell:cell(2,id)});
 assert.ok(Math.abs(contextualTurnoverCost(v,0)-1.4)<1e-9);
 v.players[1].activated=true;
 assert.ok(Math.abs(contextualTurnoverCost(v,0)-1.34)<1e-9);
 assert.equal(contextualTurnoverCost({...v,bonus:true},0),1);
 assert.equal(contextualTurnoverCost({...v,match:undefined},0),1);
});
test('pickup risk distinguishes Sure Hands, rain and immediate scoring',()=>{
 const v=view(),p={player:0,destination:v.ball.cell,steps:[{kind:'step',to:v.ball.cell}],spent:1,success:2/3,hasBall:true};
 const skilled=evaluatePath(v,p).risk;
 v.players[0].player.profile.skills=[];
 const plain=evaluatePath(v,p).risk;
 assert.ok(Math.abs(plain-skilled-24*(1/3-1/9))<1e-9);
 assert.ok(evaluatePath({...v,weather:'rain'},p).risk>plain);
 const goal={...p,destination:cell(25,7)};
 const a=evaluatePath(v,goal).risk;
 v.players[0].player.profile.skills=[SKILLS.SureHands];
 assert.equal(evaluatePath(v,goal).risk,a);
});
test('risky marked carrier lateral movement has extra cost but forward progress does not',()=>{
 const v=view();v.ball={kind:'held',player:0};
 v.players.push({...v.players[0],id:16,side:1,cell:cell(9,7)});
 const path=(x,y,success)=>({player:0,destination:cell(x,y),steps:[{kind:'step',to:cell(x,y)}],spent:1,success,hasBall:true});
 const lateral=evaluatePath(v,path(10,8,2/3)).risk;
 const forward=evaluatePath(v,path(13,7,2/3)).risk;
 assert.ok(Math.abs(lateral-forward-4)<1e-9);
 assert.equal(evaluatePath(v,path(10,8,1)).risk,0);
 assert.equal(evaluatePath(v,path(25,7,2/3)).risk,forward);
});
