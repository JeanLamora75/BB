import fs from 'node:fs';
import assert from 'node:assert/strict';
import {receiverFixture} from './d06-fixture.mjs';
import {estimateReceiverAcquisition,rankReceiverTransfers,chooseReceiverTransfer} from '/tmp/r5-receiver/receiver-transfer-arbitration.js';
import {DrefsanteDecisionExclusions} from '/tmp/r5-receiver/drefsante-action-availability.js';
import {ReachCache} from '/tmp/r5-receiver/reach-cache.js';

const counts={receiver:0,carrier:0,special:0,exact:0,relayDominant:0,invalid:0,legalChecks:0};
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(!line.startsWith('D06_CATCH|')&&!line.startsWith('D06_SPECIAL|'))continue;
 const fields=line.split('|'),[,sideText,layoutText,method]=fields;
 if(method!=='getProbabilityToCatchBall')continue;
 const special=fields[0]==='D06_SPECIAL',target=special?'r':fields[4],result=fields.at(-1);
 const side=Number(sideText),layout=Number(layoutText),{t,a,r,options}=receiverFixture(side,layout),cache=new ReachCache();
 const native=Number(result.match(/(?:^|[:,])getProbability=([^,]+)/)?.[1]);
 const nativeLocation=Number(result.match(/getReceiverLocation=([^,]+)/)?.[1]);
 assert.ok(Number.isFinite(native)&&Number.isInteger(nativeLocation));
 const v4=estimateReceiverAcquisition(t,target,options,cache);
 const square=v4.receiverLocation?v4.receiverLocation.y*t.match.width+v4.receiverLocation.x:-1;
 const exact=Math.abs(v4.probability-native)<1e-8&&square===nativeLocation;
 counts[special?'special':target==='a'?'carrier':'receiver']++;
 if(exact)counts.exact++;
 if(target==='r'&&v4.probability>Math.max(v4.alternatives.pass,v4.alternatives.handoff)+1e-8)counts.relayDominant++;
 if(target==='r'&&nativeLocation===-1)counts.invalid++;
 console.log('D06_ARBITRATION '+JSON.stringify({side,layout,target,native,nativeLocation,v4,square,exact}));
 const candidates=rankReceiverTransfers(t,target,options,cache);
 assert.deepEqual(chooseReceiverTransfer(t,target,options,cache),candidates[0]);
 if(target==='a'||nativeLocation===-1)assert.equal(candidates.length,0);
 for(let i=0;i<candidates.length;i++){
  const c=candidates[i];
  assert.ok(c.probability>0&&c.probability<=1);
  assert.equal(c.first.playerId,a.id);
  if(i)assert.ok(candidates[i-1].probability>=c.probability-1e-12);
  if(c.relay){
   assert.equal(new Set([c.relay.carrierId,c.relay.relayId,c.relay.receiverId]).size,3);
   assert.equal(c.first.targetId,c.relay.relayId);
   assert.equal(c.relay.second.targetId,target);
   assert.notEqual(c.first.kind,c.relay.second.kind);
  }else assert.equal(c.first.targetId,target);
 }
 if(target==='r'){
  const disabled={...t,resources:{...t.resources,pass:false,handoff:false}};
  assert.equal(rankReceiverTransfers(disabled,target,options,cache).length,0);
  const ex=new DrefsanteDecisionExclusions(new Set([r.id])); // explicit reservation, even if the actor is DONE
  const nativeInsert=new DrefsanteDecisionExclusions();nativeInsert.addException(r,'arbitration test');
  assert.equal(nativeInsert.allows(r.id,'receive'),r.used);
  assert.equal(rankReceiverTransfers(t,target,{...options,exclusions:ex},cache).length,0);
  for(const kind of ['pass','handoff']){
   const state={...t,resources:{...t.resources,[kind]:false}};
   assert.ok(rankReceiverTransfers(state,target,options,cache).every(c=>!c.relay&&c.kind!==kind));
  }
  counts.legalChecks++;
 }
}
console.log('D06 acquisition arbitration '+JSON.stringify(counts));
assert.equal(counts.receiver,116);assert.equal(counts.carrier,116);assert.equal(counts.special,68);
assert.equal(counts.exact,300,'acquisition probability or location divergence');
assert.equal(counts.relayDominant,16,'relay dominance coverage divergence');
assert.equal(counts.invalid,6);assert.equal(counts.legalChecks,184);
