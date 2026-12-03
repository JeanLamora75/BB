import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,SKILLS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {candidates} from '../dist/ai/policy-a.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {offensiveUrgency,skillChance} from '../dist/ai/offense.js';
import {evaluatePath} from '../dist/ai/evaluation.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
function fixture(){let seed=0;while(Rng.fromSeed(seed,0).die(6)<3)seed++;const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,ballCell:cell(7,7)});d.begin(8,'move');d.step(cell(7,7));d.finishAction();const v=d.tacticalView();return {...v,players:v.players.map(p=>p.id===8?{...p,activated:false}:p)};}
function skill(v,id,skills){return {...v,players:v.players.map(p=>p.id===id?{...p,player:{...p.player,profile:{...p.player.profile,skills}}}:p)};}
const transfers=v=>candidates(v,new SearchBudget(1000));
test('R2-07: Pass and Catch improve evaluated direct transfers, used actions excluded',()=>{
 const v=skill(skill(fixture(),8,[]),9,[]),s=skill(skill(v,8,[SKILLS.Pass]),9,[SKILLS.Catch]);
 for(const kind of ['pass','handoff']){const a=transfers(v).find(x=>x.kind===kind&&x.target===9),b=transfers(s).find(x=>x.kind===kind&&x.target===9);assert.ok(a&&b);assert.ok(b.value>a.value);}
 assert.ok(transfers({...s,used:['pass','handoff']}).every(x=>x.kind!=='pass'&&x.kind!=='handoff'));assert.equal(skillChance(.5,true),.75);
});
test('R2-08: current turn included, urgency depends on real score and remaining time',()=>{
 const v=fixture(),early={...v,match:{half:2,turns:[1,1],score:[0,1]}},late={...v,match:{half:2,turns:[8,7],score:[0,1]}},ahead={...late,match:{...late.match,score:[1,0]}};
 assert.equal(offensiveUrgency(early).remaining,8);assert.equal(offensiveUrgency(late).remaining,1);assert.ok(offensiveUrgency(late).progress>offensiveUrgency(early).progress);assert.ok(offensiveUrgency(late).risk<offensiveUrgency(ahead).risk);
 const p={player:8,destination:cell(10,7),steps:[{kind:'step',to:cell(10,7)}],spent:3,success:.8,hasBall:true};assert.ok(evaluatePath(late,p).total>evaluatePath(early,p).total);assert.equal(offensiveUrgency({...late,bonus:true}).risk,1);
});
