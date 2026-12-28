import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeAnticipationPlans} from '../dist/ai/v2/anticipation-actions.js';
import {chooseAnticipationPolicy} from '../dist/ai/v2/anticipation-policy.js';
import {selectAnticipationActions} from '../dist/ai/v2/anticipation-tree.js';
test('regeneration preserves existing plan progress',()=>{
 const old={plan:{id:'a'},tasks:[{id:'first',state:'completed'}]};
 const fresh={plan:{id:'a'},tasks:[{id:'first',state:'pending'}]};
 const other={plan:{id:'b'},tasks:[]};
 assert.deepEqual(mergeAnticipationPlans([old],[fresh,other]),[old,other]);
});
test('unknown stopping value does not force end turn',()=>{
 const bounds={lower:-1,upper:1};
 const end={action:{kind:'end-turn',reason:'choice'},interval:bounds};
 assert.equal(chooseAnticipationPolicy({alternatives:[end],reason:'partial-decision'},bounds).action,null);
});
test('touchdown survives narrow selection alongside end turn',()=>{
 const end={kind:'end-turn',reason:'choice'};
 const move={kind:'move',player:1,outcomes:[]};
 const td={kind:'move',player:2,outcomes:['touchdown']};
 assert.deepEqual(selectAnticipationActions([end,move,td],1),[end,td]);
});
