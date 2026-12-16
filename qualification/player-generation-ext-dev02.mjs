import assert from 'node:assert/strict';
import {portraitGeneration} from '../src/data-studio/services/portrait-generation.mjs';
const refs={"orc":"658ba2e1d96f5e74b43437434c8888b0fa8f08026156622df00bb3fef07a9007","elf":"3261f6e7773a92f5f3618f2572d388f38cd79da9a7ff56644086a55f23dad3e7","dwarf":"9e78e1c0cb2f45734fb2b6b4f2d1766ae9582ea97ec7f2fbc02e1110c380f866"};
for(const [race,sha] of Object.entries(refs)){
 const c=await portraitGeneration('catalogue',{race,gender:'male'});
 assert.equal(c.generationAllowed,true);assert.equal(c.provenance.catalogueSha256,sha);
 const {config}=await portraitGeneration('generate',{race,gender:'male',existing:false,replace:false});
 assert.equal(config.identity.speciesId,race);assert.equal(config.identity.gender,'male');
 assert.equal(config.provenance.catalogueSha256,sha);
 const v=await portraitGeneration('validate',{race,gender:'male',config});
 assert.deepEqual(v.config,config);
 const result=await portraitGeneration('verify-composition',{race,gender:'male',config});
 assert.equal(result.ok,true);assert.equal(result.verification.width,512);assert.equal(result.verification.height,512);assert.equal(result.verification.mode,'RGBA');
 assert.match(result.verification.pngSha256,/^[a-f0-9]{64}$/);assert.match(result.verification.pixelSha256,/^[a-f0-9]{64}$/);
 await assert.rejects(portraitGeneration('generate',{race,gender:'female',existing:false,replace:false}),{code:'CATALOGUE_UNAVAILABLE'});
 console.log('EXT Node/Python boundary PASS',race,result.verification.pngSha256);
}
