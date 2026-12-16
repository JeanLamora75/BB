import test from 'node:test';
import assert from 'node:assert/strict';
import {validatePortraitWrite} from '../../src/data-studio/services/portrait-write-contract.mjs';
const readPermanent=async p=>{assert.equal(p,'assets/portraits/custom/example.png');};
test('none and permanent modes',async()=>{
 assert.equal(await validatePortraitWrite({},null,{readPermanent}),null);
 assert.equal(await validatePortraitWrite({portrait_path:'assets/portraits/custom/example.png'},null,{readPermanent}),null);
});
test('ambiguous and cache modes fail before persistence',async()=>{
 await assert.rejects(validatePortraitWrite({portrait_config:{},portrait_path:'x'},null,{readPermanent}),{code:'AMBIGUOUS_MODE'});
 await assert.rejects(validatePortraitWrite({portrait_path:'assets/portraits/cache/a.png'},null,{readPermanent}),{code:'UNREGISTERED_PERMANENT_PORTRAIT'});
});
test('invalid procedural contract rejected by real Python boundary',async()=>{
 await assert.rejects(validatePortraitWrite({portrait_config:{},race_id:'human',gender:'male'},null,{readPermanent}),{code:'INVALID_STRUCTURE'});
});
test('unrelated edits preserve historical data',async()=>{
 const previous={portrait_config:{legacy:true},portrait_path:'legacy',race_id:'human',gender:'male'};
 assert.deepEqual(await validatePortraitWrite({...previous,age:42},previous,{readPermanent}),previous.portrait_config);
});
