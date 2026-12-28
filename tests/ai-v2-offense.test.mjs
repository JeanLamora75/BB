import test from 'node:test';
import assert from 'node:assert/strict';
import { cell } from '../dist/index.js';
import { SearchBudget } from '../dist/ai/paths.js';
import { chooseOffense } from '../dist/ai/v2/offense.js';

const player = (at) => ({id:1,side:0,cell:at,status:'standing',activated:false,spent:0,
  leapUsed:false,dodgeUsed:false,player:{profile:{ma:6,ag:3,skills:[]}}});
const view = (x,ball={kind:'held',player:1}) => ({
  side:0,attackX:25,weather:'nice',ball,players:[player(cell(x,7))],
  activation:null,used:[],bonus:false,bonusEligible:[],blocked:false,turnover:false,
  match:{half:1,turns:[7,7],score:[0,0],turnsPerHalf:8}
});
test('V2 chooses an available scoring route',()=>{
  const d=chooseOffense(view(24),new SearchBudget(250));
  assert.equal(d.kind,'move');assert.equal(d.intention,'SCORE');assert.equal(d.path.success,1);
});
test('V2 advances a carrier outside scoring range',()=>{
  const d=chooseOffense(view(10),new SearchBudget(250));
  assert.equal(d.kind,'move');assert.equal(d.intention,'ADVANCE_BALL');
});
test('V2 targets a nearby loose ball',()=>{
  const d=chooseOffense(view(10,{kind:'loose',cell:cell(11,7)}),new SearchBudget(250));
  assert.equal(d.kind,'move');assert.equal(d.intention,'RECOVER_BALL');
});
test('V2 respects exhausted budget and unsupported activation',()=>{
  assert.deepEqual(chooseOffense(view(10),new SearchBudget(0)),{kind:'end',reason:'budget-exhausted'});
  assert.deepEqual(chooseOffense({...view(10),activation:{id:1,action:'move'}},new SearchBudget(250)),{kind:'end',reason:'unsupported-context'});
});

test('V2 preserves certain scoring priority with available receiver',()=>{
 const v=view(24);
 v.players.push({...player(cell(23,8)),id:2});
 const budget=new SearchBudget(250);
 const d=chooseOffense(v,budget);
 assert.equal(d.intention,'SCORE');assert.equal(d.path.success,1);
 assert.ok(budget.used<=budget.limit);
});
test('V2 offensive search is deterministic and bounded across budgets',()=>{
 for(const limit of [0,1,8,32,250]){
  const a=new SearchBudget(limit),b=new SearchBudget(limit);
  assert.deepEqual(chooseOffense(view(10),a),chooseOffense(view(10),b));
  assert.equal(a.used,b.used);assert.ok(a.used<=limit);
 }
});

import {offensiveLanePreference,offensivePassPreference} from '../dist/ai/v2/offensive-tactics.js';
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8')).tactics;
const tactical=(id,x=10)=>({...view(x),v2Tactic:catalog.find(t=>t.id===id)});
test('V2 offensive preferences distinguish lanes and mirror physical orientation',()=>{
 const left=tactical('off_left'),right=tactical('off_right');
 assert.ok(offensiveLanePreference(left,cell(15,3))>offensiveLanePreference(left,cell(15,11)));
 assert.equal(offensiveLanePreference(left,cell(15,3)),offensiveLanePreference(right,cell(15,11)));
 assert.equal(offensiveLanePreference(left,cell(15,3)),offensiveLanePreference({...left,attackX:0},cell(10,11)));
 const axial=tactical('off_axial'),spread=tactical('off_spread');
 assert.ok(offensiveLanePreference(axial,cell(15,7))>offensiveLanePreference(axial,cell(15,3)));
 assert.ok(offensiveLanePreference(spread,cell(15,3))>offensiveLanePreference(spread,cell(15,7)));
 assert.ok(offensivePassPreference(spread)>offensivePassPreference(axial));
 assert.equal(offensiveLanePreference(tactical('off_balanced'),cell(15,3)),0);
});
test('V2 all offensive tactics preserve certain scoring priority',()=>{
 for(const t of catalog.filter(t=>t.mode==='offensive')){
  const d=chooseOffense(tactical(t.id,24),new SearchBudget(250));
  assert.equal(d.intention,'SCORE');assert.equal(d.path.success,1);
 }
});

import {analyzeBreaches} from '../dist/ai/v2/breach.js';
test('V2 breach analysis distinguishes released zones from occupied squares',()=>{
 const v=view(10);
 v.players.push({...player(cell(11,7)),id:2,side:1});
 const [target]=analyzeBreaches(v,new SearchBudget(100));
 assert.equal(target.target,2);
 assert.ok(target.releasedCells.includes(cell(12,7)));
 assert.ok(!target.releasedCells.includes(cell(11,7)));
 v.players.push({...player(cell(12,8)),id:3,side:1});
 const overlapping=analyzeBreaches(v,new SearchBudget(100)).find(t=>t.target===2);
 assert.ok(!overlapping.releasedCells.includes(cell(12,7)));
 v.players[1].status='prone';
 assert.ok(!analyzeBreaches(v,new SearchBudget(100)).some(t=>t.target===2));
});
test('V2 breach analysis is bounded, mirrored and requires eligible carrier',()=>{
 const v=view(10);
 v.players.push({...player(cell(11,7)),id:2,side:1});
 const mirrored={...v,attackX:0,players:[player(cell(15,7)),{...player(cell(14,7)),id:2,side:1}]};
 assert.equal(analyzeBreaches(v,new SearchBudget(100))[0].coverageReduction,analyzeBreaches(mirrored,new SearchBudget(100))[0].coverageReduction);
 for(const limit of [0,1,3,100]){
  const a=new SearchBudget(limit),b=new SearchBudget(limit);
  assert.deepEqual(analyzeBreaches(v,a),analyzeBreaches(v,b));
  assert.ok(a.used<=limit);
 }
 v.players[0].activated=true;
 assert.deepEqual(analyzeBreaches(v,new SearchBudget(100)),[]);
});

import {chooseBreachAttack} from '../dist/ai/v2/breach.js';
import {executeDefensiveBlock,executeOffensiveMove} from '../dist/ai/v2/executor.js';
test('V2 breach attack requires projected progress and respects budget',()=>{
 const v=view(10);
 v.players[0].player.profile.st=3;
 v.players.push({...player(cell(11,8)),id:2,player:{profile:{ma:6,ag:3,st:5,skills:[]}}},
 {...player(cell(11,7)),id:16,side:1,player:{profile:{ma:6,ag:3,st:3,skills:[]}}});
 const budget=new SearchBudget(4000);
 const d=chooseBreachAttack(v,budget,0,0.5,1/6);
 assert.equal(d?.kind,'block');assert.equal(d.target,16);assert.equal(d.player,2);
 assert.ok(d.turnover<=1/6);assert.ok(budget.used<=4000);
 assert.equal(chooseBreachAttack(v,new SearchBudget(4000),6,0.5,1/6),undefined);
 assert.equal(chooseBreachAttack(v,new SearchBudget(0),0,0.5,1/6),undefined);
});
test('V2 breach execution rejects wrong possession and invalid blitz target before activation',()=>{
 const v=view(10);
 v.players.push({...player(cell(11,8)),id:2},{...player(cell(11,7)),id:16,side:1});
 const d={side:0,bonusActive:false,tacticalView:()=>v,begin(){assert.fail('unexpected activation');}};
 const block={kind:'block',intention:'OPEN_BREACH',player:2,target:16,success:0.75,turnover:1/9};
 v.ball={kind:'held',player:16};
 assert.equal(executeDefensiveBlock(d,block).reason,'invalidated');
 v.ball={kind:'held',player:1};
 const to=cell(12,8);
 const blitz={kind:'blitz',intention:'OPEN_BREACH',target:99,success:0.75,turnover:1/9,path:{player:2,destination:to,steps:[{kind:'step',to}],spent:1,success:1,hasBall:false}};
 assert.equal(executeOffensiveMove(d,blitz).reason,'invalidated');
 v.used=['blitz'];
 assert.equal(executeOffensiveMove(d,{...blitz,target:16}).reason,'invalidated');
});

import {chooseBreachSupport} from '../dist/ai/v2/breach.js';
test('V2 breach preparation is bounded and excludes unavailable carrier',()=>{
 const v=view(10);
 v.players[0].player.profile.st=3;
 v.players.push({...player(cell(11,8)),id:2,player:{profile:{ma:6,ag:3,st:3,skills:[]}}},
 {...player(cell(11,7)),id:16,side:1,player:{profile:{ma:6,ag:3,st:3,skills:[]}}},
 {...player(cell(13,9)),id:3,player:{profile:{ma:6,ag:3,st:3,skills:[]}}});
 for(const limit of [0,8,250,4000]){
  const a=new SearchBudget(limit),b=new SearchBudget(limit);
  const result=chooseBreachSupport(v,a,0,0.5,1/6);
  assert.deepEqual(result,chooseBreachSupport(v,b,0,0.5,1/6));
  assert.ok(a.used<=limit);
  if(result){assert.equal(result.path.success,1);assert.notEqual(result.path.player,result.attacker);assert.notEqual(result.path.player,1);assert.ok(result.gain>0);}
 }
 v.players[0].activated=true;
 assert.equal(chooseBreachSupport(v,new SearchBudget(4000),0,0.5,1/6),undefined);
});

test('V2 collective allocation preserves scoring priority and bounded search',()=>{
 const v=view(24);
 v.players.push({...player(cell(22,8)),id:2});
 for(const limit of [250,500,1000]){
  const a=new SearchBudget(limit),b=new SearchBudget(limit);
  const d=chooseOffense(v,a);
  assert.equal(d.intention,'SCORE');assert.equal(d.path.success,1);
  assert.deepEqual(d,chooseOffense(v,b));assert.ok(a.used<=limit);
 }
});

import {carrierBlockOdds} from '../dist/ai/v2/defense.js';
import {SKILLS} from '../dist/index.js';
test('V2 selects a certain assist that unlocks a previously unsafe block',()=>{
 const v=view(10);
 v.players[0].player.profile.st=3;
 const attacker={...player(cell(12,8)),id:2,player:{profile:{ma:6,ag:3,st:3,skills:[SKILLS.Block]}}};
 const target={...player(cell(12,7)),id:16,side:1,player:{profile:{ma:6,ag:3,st:3,skills:[]}}};
 const helper={...player(cell(14,9)),id:3,player:{profile:{ma:6,ag:3,st:3,skills:[]}}};
 v.players.push(attacker,target,helper);
 const before=carrierBlockOdds(v,attacker,target);
 const plan=chooseBreachSupport(v,new SearchBudget(12000),0,0.6,1/6);
 assert.ok(plan,'expected a useful assist');
 assert.equal(plan.attacker,2);assert.equal(plan.target,16);assert.equal(plan.path.player,3);
 const projected={...v,players:v.players.map(p=>p.id===3?{...p,cell:plan.path.destination,activated:true}:p)};
 const after=carrierBlockOdds(projected,attacker,target);
 assert.ok(after.success>before.success);assert.ok(after.turnover<=1/6);
 const block=chooseBreachAttack(projected,new SearchBudget(12000),0,0.6,1/6);
 assert.equal(block?.kind,'block');assert.equal(block.target,16);
 const preferred=chooseBreachAttack(projected,new SearchBudget(12000),0,0.6,1/6,new DecisionPathCache(),{attacker:2,target:16});
 assert.equal(preferred?.kind,'block');assert.equal(preferred.player,2);assert.equal(preferred.target,16);
 assert.equal(chooseBreachAttack(projected,new SearchBudget(12000),0,0.6,1/6,new DecisionPathCache(),{attacker:99,target:16}),undefined);

});

import {DecisionPathCache} from '../dist/ai/v2/path-cache.js';
test('V2 path cache reuses identical truncated searches without charging expansions',()=>{
 const v=view(10),cache=new DecisionPathCache();
 const a=new SearchBudget(8),b=new SearchBudget(8);
 const first=cache.search(v,1,a,true,'local'),second=cache.search(v,1,b,true,'local');
 assert.equal(first.exhausted,true);
 assert.deepEqual(second,{...first,expanded:0});
 assert.equal(b.used,0);assert.equal(cache.misses,1);assert.equal(cache.hits,1);assert.equal(cache.savedExpansions,a.used);
 for(const [board,limit,mode,orientation] of [[v,9,true,'local'],[{...v},8,true,'local'],[v,8,false,'local'],[v,8,true,'objective']]){
  const budget=new SearchBudget(limit);cache.search(board,1,budget,mode,orientation);assert.ok(budget.used>0);
 }
 assert.equal(cache.hits,1);assert.equal(cache.misses,5);
});
test('V2 path cache reuses complete results only within compatible budgets',()=>{
 const v=view(24),cache=new DecisionPathCache();
 v.players[0].player.profile.ma=1;
 const a=new SearchBudget(100),first=cache.search(v,1,a,true);
 assert.equal(first.exhausted,false);assert.ok(first.expanded>1);
 const small=new SearchBudget(1);assert.equal(cache.search(v,1,small,true).exhausted,true);
 const large=new SearchBudget(200);assert.deepEqual(cache.search(v,1,large,true),{...first,expanded:0});
 assert.equal(large.used,0);assert.equal(cache.hits,1);
});

test('V2 revalidates a prepared corridor on the current board',()=>{
 const v=view(10);
 v.players[0].player.profile.ma=1;
 const target=cell(11,8);
 const select=(board,limit=250)=>chooseOffense(board,new SearchBudget(limit),false,new DecisionPathCache(),undefined,undefined,target);
 const d=select(v);
 assert.equal(d.intention,'ADVANCE_BALL');assert.equal(d.path.destination,target);assert.equal(d.path.success,1);
 const obstructed={...v,players:[...v.players,{...player(target),id:2,activated:true}]};
 const alternative=select(obstructed);
 assert.equal(alternative.intention,'ADVANCE_BALL');assert.notEqual(alternative.path.destination,target);
 assert.equal(select(v,0).reason,'budget-exhausted');
});
test('V2 prepared objectives never override an identified touchdown',()=>{
 const v=view(24);
 for(const limit of [250,500,1000]){
  const budget=new SearchBudget(limit);
  const d=chooseOffense(v,budget,false,new DecisionPathCache(),{attacker:99,target:98},97,cell(24,8));
  assert.equal(d.intention,'SCORE');assert.equal(d.path.success,1);assert.ok(budget.used<=limit);
 }
});
