import test from 'node:test';
import assert from 'node:assert/strict';
import {observeOffense,offensiveSearchPressure} from '../dist/ai/v2/offensive-context.js';
const observation=(turn,extra={})=>({driveId:'drive-1',side:0,half:1,turn,distance:15,routeDistance:null,scoreRoute:null,...extra});
test('repeated activations do not count as stagnant turns',()=>{
 let m=observeOffense(null,observation(1));
 for(let i=0;i<11;i++)m=observeOffense(m,observation(1));
 assert.equal(m.stagnantTurns,0);
 assert.equal(m.observedTurns,1);
});
test('four stagnant turns broaden search urgently',()=>{
 let m=observeOffense(null,observation(1));
 for(let t=2;t<=5;t++)m=observeOffense(m,observation(t));
 assert.equal(m.stagnantTurns,4);
 assert.equal(offensiveSearchPressure(m),'urgent-broaden');
});
test('better route without longitudinal progress resets stagnation',()=>{
 let m=observeOffense(null,observation(1,{routeDistance:12,scoreRoute:0}));
 m=observeOffense(m,observation(2));
 m=observeOffense(m,observation(3,{routeDistance:8,scoreRoute:0}));
 assert.equal(m.stagnantTurns,0);
 assert.equal(m.turnImproved,true);
});
test('strategic intent expires and loss of possession clears memory',()=>{
 let m={...observeOffense(null,observation(1)),intent:'protect',intentTurn:1};
 m=observeOffense(m,observation(2));
 assert.equal(m.intent,'protect');
 m=observeOffense(m,observation(3));
 assert.equal(m.intent,undefined);
 assert.equal(observeOffense(m,null),null);
});
test('new drive resets offensive history',()=>{
 const m={...observeOffense(null,observation(1)),intent:'protect',intentTurn:1};
 const next=observeOffense(m,observation(1,{driveId:'drive-2'}));
 assert.equal(next.intent,undefined);
 assert.equal(next.observedTurns,1);
});
