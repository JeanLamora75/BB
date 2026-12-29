import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {referenceStateValue,expectedReferenceValue} from '../dist/ai/v3/evaluation.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',player:{profile:{ma:6,skills:[]}}});
const v={side:0,attackX:25,closed:false,scorer:null,ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(16,1,1,1)],match:{half:1,turnsPerHalf:8,turns:[2,1],score:[1,0]}};
test('V3 terminal margin is exact and intermediate value is antisymmetric',()=>{
 assert.equal(referenceStateValue(v,0,true),1);
 assert.equal(referenceStateValue(v,1,true),-1);
 assert.equal(referenceStateValue(v,0),-referenceStateValue(v,1));
 const advanced={...v,players:[unit(0,0,20,7),v.players[1]]};
 assert.ok(referenceStateValue(advanced,0)>referenceStateValue(v,0));
});
test('V3 incomplete projection is not normalized or ranked as known',()=>{
 const result={settled:true,view:v,matchTerminal:true,phase:'finished'};
 const partial=expectedReferenceValue({complete:false,outcomes:[{probability:.5,result}]},0);
 assert.equal(partial.value,null);assert.equal(partial.knownMass,.5);assert.equal(partial.partialValue,.5);
 const full=expectedReferenceValue({complete:true,outcomes:[{probability:1,result}]},0);
 assert.equal(full.value,1);
});
