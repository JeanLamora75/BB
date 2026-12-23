import test from 'node:test';
import assert from 'node:assert/strict';
import {selectPopulationEntries,runPopulationValidation} from '../../src/data-studio/services/world-population-validation.mjs';
test('validation filters excluded proposals and locality',()=>{
 const preview={prepared:{proposals:[{id:'a',destination_id:'x'},{id:'b',destination_id:'x',excluded:true},{id:'c',destination_id:'y'}]},bots:{proposals:[{clubId:'d',homeDestinationId:'x'}]}};
 assert.deepEqual(selectPopulationEntries(preview,{category:'all',locality:'x'}).map(e=>e.id),['a','d']);
});
test('retry skips successes and persists progress',async()=>{
 const entries=['a','b'].map(id=>({id,kind:'place',name:id,proposal:{id}}));const job={results:[],state:'running'};let calls=[],snapshots=[];
 const save=async j=>snapshots.push(structuredClone(j));
 await runPopulationValidation(null,entries,job,{save,place:async(_,p)=>{calls.push(p.id);if(p.id==='b')throw Error('failure');return {replayed:false};}});
 assert.deepEqual(job.results.map(r=>r.state),['created','failed']);
 await runPopulationValidation(null,entries,job,{save,place:async(_,p)=>{calls.push(p.id);return {replayed:true};}});
 assert.deepEqual(calls,['a','b','b']);assert.deepEqual(job.results.map(r=>r.state),['created','replayed']);assert.equal(snapshots.at(-1).state,'finished');
});
