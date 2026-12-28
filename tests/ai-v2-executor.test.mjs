import test from 'node:test';
import assert from 'node:assert/strict';
import { cell } from '../dist/index.js';
import { executeOffensiveMove } from '../dist/ai/v2/executor.js';

function fixture() {
  const p={id:1,side:0,cell:cell(10,7),status:'standing',activated:false,spent:0,
    leapUsed:false,player:{profile:{ma:6,skills:[]}}};
  const d={side:0,bonusActive:false,closed:false,scorer:null,turnover:false,pending:null,activation:null,
    player:()=>p,occupant:()=>-1,
    tacticalView(){return {side:0,attackX:25,ball:{kind:'held',player:1},players:[p],
      blocked:false,turnover:this.turnover,activation:this.activation,bonus:false};},
    begin(id,action){this.activation={id,action};p.activated=true;},
    step(to){p.cell=to;p.spent++;},
    finishAction(){this.activation=null;},
    assertConsistent(){}
  };
  return {d,p};
}
const decision=(to)=>({kind:'move',intention:'ADVANCE_BALL',horizon:3,exposure:0,
  path:{player:1,destination:to,steps:[{kind:'step',to}],spent:1,success:1,hasBall:true}});
test('V2 executor completes one activation',()=>{
  const {d,p}=fixture(),to=cell(11,7);
  assert.deepEqual(executeOffensiveMove(d,decision(to)),{reason:'completed',steps:1});
  assert.equal(p.cell,to);assert.equal(d.activation,null);
});
test('V2 executor rejects nonadjacent first step without activation',()=>{
  const {d,p}=fixture();
  assert.deepEqual(executeOffensiveMove(d,decision(cell(15,7))),{reason:'invalidated',steps:0});
  assert.equal(p.activated,false);
});
test('V2 executor stops after turnover',()=>{
  const {d}=fixture();
  d.step=function(){this.turnover=true;this.activation=null;};
  assert.deepEqual(executeOffensiveMove(d,decision(cell(11,7))),{reason:'turnover',steps:1});
});

import {TEAMS,instantiate} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {autoSetup} from '../dist/ai/match.js';
import {executeDefensiveBlock} from '../dist/ai/v2/executor.js';
function breachDrive(blitz,seed){
 const team=TEAMS[0],setup=[autoSetup(instantiate(team,0).map((_,i)=>i),0),autoSetup(instantiate(team,1).map((_,i)=>16+i),1)];
 const [carrier,actor]=setup[0].map(p=>p.id),target=setup[1][0].id;
 const placement=setup.map((side,s)=>side.map((p,i)=>({...p,cell:s===0?(i===0?cell(5,7):i===1?cell(blitz?9:10,7):cell(1,i)):i===0?cell(11,7):cell(24,i)})));
 const d=new Drive({teams:[team,team],first:0,seed,weather:'nice',setup,kickoffPlacement:placement,ballCell:cell(5,7),kickoffLanding:{receiver:0,cell:null},onBonusEnd:()=>0,rerolls:[0,0]});
 d.awardTouchback(carrier);
 return {d,carrier,actor,target};
}
test('V2 real Drive resolves offensive blocks and blitzes without consuming carrier',()=>{
 for(const blitz of [false,true]){
  let completed=false;
  for(let seed=1;seed<=20;seed++){
   const {d,carrier,actor,target}=breachDrive(blitz,seed);
   const common={intention:'OPEN_BREACH',target,success:0.5,turnover:1/6};
   const to=cell(10,7);
   const result=blitz?executeOffensiveMove(d,{...common,kind:'blitz',path:{player:actor,destination:to,steps:[{kind:'step',to}],spent:1,success:1,hasBall:false}}):executeDefensiveBlock(d,{...common,kind:'block',player:actor});
   d.assertConsistent();
   assert.ok(['completed','turnover'].includes(result.reason),result.reason);
   assert.equal(d.player(carrier).activated,false);
   assert.equal(d.ball.kind,'held');assert.equal(d.ball.player,carrier);
   if(result.reason==='completed'){assert.equal(d.player(actor).activated,true);assert.equal(d.activation,null);completed=true;break;}
  }
  assert.ok(completed,'expected a completed offensive attack');
 }
});
