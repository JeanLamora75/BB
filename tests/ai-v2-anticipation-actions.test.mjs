import test from 'node:test';
import assert from 'node:assert/strict';
import {createAnticipationRegenerator} from '../dist/ai/v2/anticipation-actions.js';
const limits={pathExpansions:0,perStatePaths:0,states:0,destinations:0,macros:0,collective:{plans:0,entries:0,combat:0,pairs:0,coordinated:0}};
const view={side:0,activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false};
test('exhausted regeneration preserves end turn without inventing actions',()=>{
 const g=createAnticipationRegenerator(limits);
 assert.deepEqual(g.regenerate(view).actions,[{kind:'end-turn',reason:'choice'}]);
 assert.deepEqual(g.usage(),{states:0,pathExpansions:0,skipped:1,snapshotCache:{hits:0,misses:0,savedExpansions:0,evictions:0,entries:0}});
});
test('blocked state never generates an end turn',()=>{
 const g=createAnticipationRegenerator(limits);
 assert.deepEqual(g.regenerate({...view,blocked:true}).actions,[]);
});
test('turnover permits only end turn',()=>{
 const g=createAnticipationRegenerator(limits);
 assert.deepEqual(g.regenerate({...view,turnover:true}).actions,[{kind:'end-turn',reason:'turnover'}]);
});
test('negative budget rejected',()=>assert.throws(()=>createAnticipationRegenerator({...limits,states:-1})));
