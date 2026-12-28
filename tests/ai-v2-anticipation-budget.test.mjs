import test from 'node:test';
import assert from 'node:assert/strict';
import {selectAnticipationActions} from '../dist/ai/v2/anticipation-tree.js';
const end={kind:'end-turn',reason:'choice'};
const move=(player,outcomes=[])=>({kind:'move',player,outcomes,destination:null});
test('zero width preserves end turn',()=>assert.deepEqual(selectAnticipationActions([move(0),end],0),[end]));
test('scoring and distinct action families preserved',()=>{
 const td=move(0,['touchdown']),block={kind:'block',player:1},pass={kind:'pass',player:2};
 assert.deepEqual(selectAnticipationActions([move(0),block,pass,td,end],3),[end,td,block,pass]);
});
test('invalid width rejected',()=>assert.throws(()=>selectAnticipationActions([end],-1)));
