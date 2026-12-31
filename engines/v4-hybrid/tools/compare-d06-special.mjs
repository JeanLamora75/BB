import fs from 'node:fs';
import assert from 'node:assert/strict';
import {receiverFixture} from './d06-fixture.mjs';
import {estimateReceiverPass,estimateDirectReceiverCatch} from '/tmp/r5-receiver/receiver-pass.js';
import {estimateReceiverHandoff,estimateVirtualReceiverHandoff} from '/tmp/r5-receiver/receiver-handoff.js';
import {estimateReceiverRelayTactical} from '/tmp/r5-receiver/receiver-relay.js';
import {ReachCache} from '/tmp/r5-receiver/reach-cache.js';
import {estimateTacticalInterception} from '/tmp/r5-receiver/receiver-transfer-skills.js';
import {luglInterceptor} from '/tmp/r5-receiver/lugl-pass-geometry.js';
const cacheByFixture=new Map();
let selfTotal=0,selfMatch=0;
const counts={observed:0,unsupported:0,match:0,byMethod:{},byGroup:{}};
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(line.startsWith('D06_SPECIAL_UNSUPPORTED|')){counts.unsupported++;console.log(line);continue;}
 if(line.startsWith('D06_SELF_HANDOFF|')){
  const [,sideText,layoutText,result]=line.split('|');
  const side=Number(sideText),layout=Number(layoutText),{t,options}=receiverFixture(side,layout);
  const state={...t,match:{...t.match,ball:{kind:'carried',playerId:'r'}}};
  const native=Number(result.match(/(?:^|[:,])getProbability=([^,]+)/)?.[1]);
  const v4=estimateVirtualReceiverHandoff(state,'r',options);
  const same=Math.abs(v4-native)<1e-8;selfTotal++;if(same)selfMatch++;
  console.log('D06_SELF_HANDOFF_COMPARE '+JSON.stringify({side,layout,native,v4,same}));
  continue;
 }
 if(!line.startsWith('D06_SPECIAL|'))continue;
 const [,sideText,layoutText,method,result]=line.split('|');
 const side=Number(sideText),layout=Number(layoutText),k=layout-129,key=side+'|'+layout;
 const native=Number(result.match(/(?:^|[:,])getProbability=([^,]+)/)?.[1]);
 assert.ok(Number.isFinite(native),'native special estimate absent');
 if(!cacheByFixture.has(key)){
  const {t,a,r,options}=receiverFixture(side,layout),cache=new ReachCache();
  const pass=estimateReceiverPass(t,'r',options,cache),handoff=estimateReceiverHandoff(t,'r',options,cache);
  const passThen=estimateReceiverRelayTactical(t,'r','pass-then-handoff',options,cache);
  const handoffThen=estimateReceiverRelayTactical(t,'r','handoff-then-pass',options,cache);
  const catchEstimate=Math.max(estimateDirectReceiverCatch(t,'r',options,cache),passThen?.probability??0,handoffThen?.probability??0);
  cacheByFixture.set(key,{t,a,r,pass,handoff,passThen,handoffThen,catchEstimate});
 }
 const {t,a,r,pass,handoff,passThen,handoffThen,catchEstimate}=cacheByFixture.get(key);
 const v4=method==='getBestProbabilityToPass'?pass?.probability??0:method==='getBestProbabilityToHandoff'?handoff:method==='getBestProbabilityToPassThenHandoff'?passThen?.probability??0:method==='getBestProbabilityToHandoffThenPass'?handoffThen?.probability??0:catchEstimate;
 const origin=pass?.action.path.at(-1)?.destination??a.position;
 const interceptor=luglInterceptor(t.match,origin,r.position,1-side);
 const tacticalInterception=estimateTacticalInterception(t.match,a,origin,r.position,k===15);
 const match=Math.abs(v4-native)<1e-8,group=k<=12?'interception':k>=31?'weather':k>=24&&k<=26?'rushSkills':'skills';
 counts.observed++;if(match)counts.match++;
 for(const [table,key] of [[counts.byMethod,method],[counts.byGroup,group]]){
  table[key]??={matched:0,total:0};table[key].total++;if(match)table[key].matched++;
 }
 console.log('D06_SPECIAL_COMPARE '+JSON.stringify({side,k,method,native,v4,match,origin,target:r.position,band:pass?.band,steps:pass?.action.path.length,move:pass?.movementProbability,accurate:pass?.accurateProbability,catch:pass?.catchProbability,interceptor:interceptor?.player.id,interceptTarget:interceptor?.target,tacticalInterception}));
}
console.log('D06 special matrix '+JSON.stringify(counts));
assert.equal(counts.observed+counts.unsupported,340,'special matrix incomplete');
assert.equal(counts.unsupported,0,'special fixtures unsupported');

console.log('D06 self handoff probe '+selfMatch+'/'+selfTotal);
assert.equal(selfTotal,16,'self handoff probe incomplete');
assert.equal(counts.match,counts.observed,'special transfer estimate divergence');
