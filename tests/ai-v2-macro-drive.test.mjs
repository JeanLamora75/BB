import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {buildMacroPool} from '../dist/ai/v2/macro-pool.js';
import {executeMacro} from '../dist/ai/v2/macro-executor.js';
const team=side=>({id:'t'+side,name:'Fixture',rerollCost:50,players:Array.from({length:3},(_,i)=>({id:String(i),profile:{role:'Fixture',ma:6,st:3,ag:3,av:8,cost:50,skills:[]}}))});
const placements=(ids,positions)=>ids.map((id,i)=>({id,cell:cell(...positions[i])}));
function drive(seed=1){
 const ids=[0,1,2],enemy=[16,17,18];
 return new Drive({teams:[team(0),team(1)],first:0,seed,weather:'nice',setup:[placements(ids,[[12,6],[12,7],[12,8]]),placements(enemy,[[13,6],[13,7],[13,8]])],kickoffPlacement:[placements(ids,[[23,7],[24,8],[10,7]]),placements(enemy,[[14,6],[14,7],[14,8]])],ballCell:cell(24,7),rerolls:[0,0]});
}
const pool=(...paths)=>({entries:paths.map(path=>({candidate:{player:path.player,at:path.destination,path,searchTruncated:false,progress:1}})),diagnostics:{searchTruncated:false,selectionTruncated:false,unknownCells:0}});
const path={player:0,destination:cell(25,7),steps:[{kind:'step',to:cell(24,7)},{kind:'step',to:cell(25,7)}],spent:2,success:2/3,hasBall:true};
test('real Drive pickup and touchdown or regulatory turnover across seeds',()=>{
 let scores=0,turnovers=0;
 for(let seed=1;seed<=32;seed++){
  const d=drive(seed),before=JSON.stringify(d.replayView());
  const r=buildMacroPool(d.tacticalView(),pool(path));
  assert.equal(JSON.stringify(d.replayView()),before);
  const a=r.actions.find(a=>a.kind==='move'&&a.player===0);
  assert.ok(a);
  const result=executeMacro(d,a);
  d.assertConsistent();
  if(result.reason==='score'){scores++;assert.equal(d.scorer,0);assert.equal(d.activation,null);}
  else{assert.equal(result.reason,'turnover');turnovers++;}
 }
 assert.ok(scores>0);assert.ok(turnovers>0);
});
test('real Drive rejects stale path before activation and executes end turn',()=>{
 const d=drive(),before=JSON.stringify(d.replayView());
 const a=buildMacroPool(d.tacticalView(),pool(path)).actions.find(a=>a.kind==='move');
 assert.equal(executeMacro(d,{...a,path:{...a.path,spent:3}}).reason,'invalidated');
 assert.equal(JSON.stringify(d.replayView()),before);
 assert.equal(executeMacro(d,{kind:'end-turn',reason:'choice'}).reason,'phase-change');
 assert.equal(d.side,1);d.assertConsistent();
});
