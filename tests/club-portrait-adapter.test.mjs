import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createProductionClubPortraits} from '../server/club/portraits.mjs';
const job={race_id:'human',draft:{referenceRevision:'ref'}};
const player={id:'fixture',race_id:'human',gender:'male',portrait_path:null,portrait_config:null};
const config={generation:{mode:'production'},identity:{speciesId:'human',gender:'male',appearanceRevision:1},provenance:{catalogueSha256:'fixture'}};
function fixture(graphic={status:'homologated',allowed:true,provenance:config.provenance}){
 const events=[];let verified=null;
 const dependencies={
  loadR2GenerationSnapshot:async()=>({graphics:{male:graphic}}),
  loadGenerationSnapshot:async()=>({revision:'ref'}),
  generationDigest:v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),
  assertR2Portrait:(p,s,proof)=>{assert.equal(p.portrait_config.generation.mode,'production');assert.equal(proof.width,512);assert.equal(s.graphics.male.allowed,true);},
  portraitGeneration:async(action,payload)=>{events.push(action);if(action==='generate'||action==='validate-production')return {config};return {ok:true,verification:{width:512,height:512,mode:'RGBA',alphaStatus:'PASS',pngSha256:'a'.repeat(64),pixelSha256:'b'.repeat(64),provenance:payload.config.provenance}};},
  createReusablePortraitGenerationSession:()=>({close:()=>events.push('worker:close')}),
  createStudioPortraitStore:async()=>({close:()=>events.push('store:close'),put:async(p,result,proof)=>{assert.equal(result.ok,true);verified=proof;events.push('put');},verify:async(p,proof)=>proof===verified}),
  ensureCache:async()=>events.push('cache'),localAssociationSecret:async()=>('a'.repeat(64)),assertPrivateDirectory:()=>{}
 };
 return {dependencies,events,adapter:()=>createProductionClubPortraits({load:async()=>dependencies,platform:'win32',env:{BB_PORTRAIT_PYTHON:'legacy.exe'},exists:()=>true,defaultCache:async()=>'/fixture-cache'})};
}
test('CLUB portrait adapter distinguishes portable Python, cache and R2 catalogue failures',async()=>{
 const missing=createProductionClubPortraits({platform:'win32',env:{BB_PORTRAIT_PYTHON:'legacy.exe'},exists:()=>false,load:async()=>{throw Error('must not launch');}});
 await assert.rejects(missing.open({},job),{code:'PORTRAIT_PYTHON_MISSING'});
 for(const [graphic,code] of [[{status:'unavailable',allowed:false,diagnostic:'PORTRAIT_GENERATOR_UNAVAILABLE'},'PORTRAIT_GENERATOR_UNAVAILABLE'],[{status:'candidate',allowed:false},'NOT_HOMOLOGATED'],[{status:'unavailable',allowed:false,diagnostic:'RESOURCE_DIGEST_MISMATCH'},'RESOURCE_DIGEST_MISMATCH']]){
  const f=fixture(graphic);await assert.rejects(f.adapter().open({},job),{code});assert.deepEqual(f.events,['cache','store:close','worker:close']);
 }
 const f=fixture();f.dependencies.ensureCache=async()=>{throw Error('private path');};
 await assert.rejects(f.adapter().open({},job),{code:'PORTRAIT_CACHE_UNAVAILABLE'});assert.deepEqual(f.events,['worker:close']);
});
test('CLUB portrait adapter validates the generated configuration before composition and stores proof',async()=>{
 const f=fixture(),session=await f.adapter().open({},job),p={...player};
 p.portrait_config=await session.generate(p);
 const proof=await session.finalize(p);assert.equal(await session.verify(p,proof),true);
 session.close();assert.deepEqual(f.events,['cache','generate','validate-production','compose-master','put','store:close','worker:close']);
});
test('CLUB portrait adapter cannot generate when saved sporting reference has changed',async()=>{
 const f=fixture();f.dependencies.loadGenerationSnapshot=async()=>({revision:'mismatch'});
 await assert.rejects(f.adapter().open({},job),{code:'REFERENCES_CHANGED'});assert.deepEqual(f.events,['cache','store:close','worker:close']);
});
