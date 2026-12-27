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
