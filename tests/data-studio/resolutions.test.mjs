import test from 'node:test';
import assert from 'node:assert/strict';
import {validateResolution,drawResolution} from '../../src/data-studio/services/resolutions.mjs';
const dice={resolution:{code:'d6',method:'dice',dice_sides:6},outcomes:Array.from({length:6},(_,i)=>({code:'face_'+(i+1),face:i+1}))};
const weighted={resolution:{code:'w',method:'weighted',dice_sides:null},outcomes:[{code:'a',weight:1},{code:'b',weight:3}]};
const fixed={resolution:{code:'f',method:'fixed',dice_sides:null},outcomes:[{code:'a'}]};
test('all six faces are reachable',()=>{for(let i=0;i<6;i++)assert.equal(drawResolution(dice,null,()=> (i+.5)/6).face,i+1);});
test('holes, duplicate faces and codes rejected',()=>{assert.throws(()=>validateResolution({...dice,outcomes:dice.outcomes.slice(1)}));assert.throws(()=>validateResolution({...dice,outcomes:dice.outcomes.map(x=>({...x,face:1}))}));assert.throws(()=>validateResolution({...dice,outcomes:dice.outcomes.map(x=>({...x,code:'same'}))}));});
test('weighted boundary and forced choice',()=>{assert.equal(drawResolution(weighted,null,()=>.249).code,'a');assert.equal(drawResolution(weighted,null,()=>.25).code,'b');assert.equal(drawResolution(weighted,'a',()=>{throw Error('unused');}).code,'a');assert.throws(()=>drawResolution(weighted,'missing'));});
test('invalid weights and fixed cardinality',()=>{assert.throws(()=>validateResolution({...weighted,outcomes:[{code:'x',weight:0}]}));assert.equal(drawResolution(fixed).code,'a');assert.throws(()=>validateResolution({...fixed,outcomes:weighted.outcomes}));});

test('ordered effect codes and empty results',()=>{const input={...fixed,outcomes:[{code:'a',effects:['heal','strength']}]};assert.deepEqual(drawResolution(input).effects,['heal','strength']);assert.deepEqual(drawResolution({...fixed,outcomes:[{code:'a',effects:[]}]}).effects,[]);});
test('duplicate or invalid association rejected',()=>{for(const effects of [['heal','heal'],['bad code'],'heal',null])assert.throws(()=>validateResolution({...fixed,outcomes:[{code:'a',effects}]}));});
test('legacy payload omits association replacement',()=>assert.equal(Object.hasOwn(validateResolution(fixed).outcomes[0],'effects'),false));
