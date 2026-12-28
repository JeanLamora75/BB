import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseAnticipationPolicy} from '../dist/ai/v2/anticipation-policy.js';
const bounds={lower:-1,upper:1};
const end={kind:'end-turn',reason:'choice'},move={kind:'move',player:0},blitz={kind:'blitz',player:1};
const a=(action,lower,upper)=>({action,interval:{lower,upper},branches:[],omittedProbability:0});
const n=(alternatives,reason='decision')=>({alternatives,reason,interval:bounds,exact:false});
test('strict dominance over stopping and other alternatives',()=>{
 const r=chooseAnticipationPolicy(n([a(end,0,0),a(move,.4,.6),a(blitz,.1,.3)]),bounds);
 assert.equal(r.action,move);assert.equal(r.certifiedWithinModel,true);
});
test('overlapping intervals permit only provisional midpoint fallback',()=>{
 const r=chooseAnticipationPolicy(n([a(end,0,.2),a(move,-.1,.7)]),bounds);
 assert.equal(r.action,move);assert.equal(r.reason,'midpoint-fallback');assert.equal(r.certifiedWithinModel,false);
});
test('unknown alternatives do not justify ending an incompletely searched turn',()=>{
 assert.equal(chooseAnticipationPolicy(n([a(end,0,0),a(move,-1,1)],'partial-decision'),bounds).action,null);
 assert.equal(chooseAnticipationPolicy(n([a(end,0,0)]),bounds).action,null);
});
test('fully unknown stopping value defers',()=>assert.equal(chooseAnticipationPolicy(n([a(end,-1,1),a(move,-1,1)]),bounds).action,null));
test('known inferior movement permits stopping',()=>assert.equal(chooseAnticipationPolicy(n([a(end,.2,.2),a(move,-.4,-.1)]),bounds).action,end));
