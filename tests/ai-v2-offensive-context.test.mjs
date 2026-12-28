import test from 'node:test';
import assert from 'node:assert/strict';
import {observeOffense,offensiveSearchPressure} from '../dist/ai/v2/offensive-context.js';
const o=(turn,extra={})=>({driveId:'d1',side:0,half:1,turn,distance:15,routeDistance:10,scoreRoute:null,...extra});
test('stationary attack broadens after consecutive turns, not activations',()=>{
 let m=observeOffense(null,o(1));
 for(let i=0;i<15;i++)m=observeOffense(m,o(1));
 assert.equal(m.stagnantTurns,0);
 for(let t=2;t<=8;t++)m=observeOffense(m,o(t));
 assert.equal(m.stagnantTurns,7);
 assert.equal(offensiveSearchPressure(m),'urgent-broaden');
});
test('real progress resets stagnation; retreat and return do not',()=>{
 let m=observeOffense(null,o(1));
 m=observeOffense(m,o(2));m=observeOffense(m,o(3,{distance:14}));
 assert.equal(m.stagnantTurns,0);
 m=observeOffense(m,o(4,{distance:16}));m=observeOffense(m,o(5,{distance:14}));
 assert.equal(m.stagnantTurns,1);
});
test('improved route resets stagnation',()=>{
 let m=observeOffense(null,o(1));m=observeOffense(m,o(2));m=observeOffense(m,o(3,{routeDistance:8}));
 assert.equal(m.stagnantTurns,0);
});
test('possession loss, new drive and missing turns reset streak',()=>{
 let m=observeOffense(null,o(1));m=observeOffense(m,o(2));
 assert.equal(observeOffense(m,null),null);
 assert.equal(observeOffense(m,o(5)).stagnantTurns,0);
 assert.equal(observeOffense(m,o(1,{driveId:'d2'})).stagnantTurns,0);
});
