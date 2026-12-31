import fs from 'node:fs';
import assert from 'node:assert/strict';
import {receiverFixture} from './d06-fixture.mjs';
import {receiverRelayPlans,relayAfterFirstSuccess,estimateReceiverRelayTactical} from '/tmp/r5-receiver/receiver-relay.js';
import {ReachCache} from '/tmp/r5-receiver/reach-cache.js';
import {DrefsanteDecisionExclusions} from '/tmp/r5-receiver/drefsante-action-availability.js';
import {luglPassBand} from '/tmp/r5-receiver/lugl-actions.js';
import {estimateReceiverPass} from '/tmp/r5-receiver/receiver-pass.js';
import {estimateReceiverHandoff} from '/tmp/r5-receiver/receiver-handoff.js';
const counts={observed:0,expanded:0,nativeReal:0,probabilityMatch:0,actorMatch:0,exact:0,degenerate:0,zero:0,plans:0,originalReal:0,originalExact:0};
let longTotal=0,longFull=0,longNoRush=0,longRestricted=0;
let legCount=0,isolatedPass=0,isolatedMatch=0,virtualTotal=0,virtualProbabilityMatch=0,virtualActorMatch=0,virtualExact=0;
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(line.startsWith('D06_LEG|')){
  const [,sideText,layoutText,owner,target,method,result]=line.split('|');
  const side=Number(sideText),layout=Number(layoutText),{t,options}=receiverFixture(side,layout);
  const state={...t,match:{...t.match,ball:{kind:'carried',playerId:owner}}},cache=new ReachCache();
  const native=Number(result.match(/(?:^|[:,])getProbability=([^,]+)/)?.[1]);
  const actor=result.match(/getWho(?:Pass|HandOff)=([^,]+)/)?.[1];
  const p=state.match.players.find(p=>p.id===owner);
  const noRush={drefsante:(s,id,o)=>{
   const reach=cache.drefsante(s,id,o);
   return {...reach,bestPaths:new Map([...reach.bestPaths].filter(([,n])=>n.steps<=p.ma))};
  }};
  const receiver=state.match.players.find(p=>p.id===target);
  const restricted={drefsante:(s,id,o)=>{
   const reach=cache.drefsante(s,id,o);
   return {...reach,bestPaths:new Map([...reach.bestPaths].filter(([,n])=>n.steps<=p.ma||(luglPassBand(n.position,receiver.position)??99)<=1))};
  }};
  const isPass=method==='getBestProbabilityToPass',actual=isPass?estimateReceiverPass(state,target,options,cache):undefined;
  const full=isPass?actual?.probability??0:estimateReceiverHandoff(state,target,options,cache);
  const ordinary=isPass?estimateReceiverPass(state,target,options,noRush)?.probability??0:estimateReceiverHandoff(state,target,options,noRush);
  const restrict=isPass?estimateReceiverPass(state,target,options,restricted)?.probability??0:undefined;
  if(layout>=113&&isPass){longTotal++;if(Math.abs(full-native)<1e-8)longFull++;if(Math.abs(ordinary-native)<1e-8)longNoRush++;if(Math.abs(restrict-native)<1e-8)longRestricted++;}
  console.log('D06_LEG_COMPARE '+JSON.stringify({side,layout,owner,target,method,native,actor,full,ordinary,restrict,steps:actual?.action.path.length,band:actual?.band,move:actual?.movementProbability}));
  legCount++;
  if(layout>=101&&layout<113&&isPass){isolatedPass++;if(Math.abs(full-native)<1e-8)isolatedMatch++;}
  continue;
 }
 if(!line.startsWith('D06_CATCH|'))continue;
 const [,sideText,layoutText,method,target,result]=line.split('|');
 if(target!=='r'||!['getBestProbabilityToPassThenHandoff','getBestProbabilityToHandoffThenPass'].includes(method))continue;
 const side=Number(sideText),layout=Number(layoutText),{t,options}=receiverFixture(side,layout);
 const order=method.includes('PassThen')?'pass-then-handoff':'handoff-then-pass';
 const native=Number(result.match(/(?:^|[:,])getProbability=([^,]+)/)?.[1]);
 const pass=result.match(/getWhoPass=([^,]+)/)?.[1],handoff=result.match(/getWhoHandOff=([^,]+)/)?.[1];
 assert.ok(Number.isFinite(native)&&pass&&handoff);
 const nativeFirst=order==='pass-then-handoff'?pass:handoff,relay=order==='pass-then-handoff'?handoff:pass;
 const genuine=nativeFirst==='a'&&relay!=='a'&&relay!=='r'&&relay!=='null';
 const plans=receiverRelayPlans(t,'r',order,options,new ReachCache()),best=plans[0];
 const virtual=estimateReceiverRelayTactical(t,'r',order,options,new ReachCache());
 const virtualP=Math.abs((virtual?.probability??0)-native)<1e-8;
 const virtualA=native===0?!virtual:virtual?.firstActorId===nativeFirst&&virtual?.intermediateId===relay;
 virtualTotal++;if(virtualP)virtualProbabilityMatch++;if(virtualA)virtualActorMatch++;if(virtualP&&virtualA)virtualExact++;
 console.log('D06_RELAY_TACTICAL '+JSON.stringify({side,layout,order,native,nativeFirst,relay,v4:virtual??null,virtualP,virtualA}));
 counts.observed++;if(layout>=89)counts.expanded++;
 for(const p of plans){
  assert.equal(new Set([p.carrierId,p.relayId,p.receiverId]).size,3);
  assert.equal(p.first.targetId,p.relayId);assert.equal(p.second.playerId,p.relayId);
  assert.notEqual(p.first.kind,p.second.kind);assert.equal(p.second.targetId,'r');
  const next=relayAfterFirstSuccess(t,p.first);
  assert.equal(next.resources[p.first.kind],false);assert.equal(next.resources[p.second.kind],true);
  assert.equal(next.match.ball.playerId,p.relayId);assert.equal(next.match.players.find(x=>x.id==='a').used,true);
  assert.equal(t.match.ball.playerId,'a');assert.ok(p.probability>0&&p.probability<=1);
  assert.equal(p.probability,p.firstEstimate*p.secondEstimate);
 }
 if(best)counts.plans++;
 if(genuine){
  counts.nativeReal++;if(layout<89)counts.originalReal++;
  const probabilityMatch=Math.abs((best?.probability??0)-native)<1e-8,actorMatch=best?.relayId===relay;
  if(probabilityMatch)counts.probabilityMatch++;
  if(actorMatch)counts.actorMatch++;
  if(probabilityMatch&&actorMatch){counts.exact++;if(layout<89)counts.originalExact++;}
 }else if(native===0)counts.zero++;else counts.degenerate++;
 if(layout===6){
  const ex=new DrefsanteDecisionExclusions(),b=t.match.players.find(p=>p.id==='b');
  ex.addException(b,'test');assert.equal(receiverRelayPlans(t,'r',order,{...options,exclusions:ex}).length,0);
  assert.equal(receiverRelayPlans({...t,resources:{...t.resources,pass:false}},'r',order,options).length,0);
 }
 console.log('D06_RELAY '+JSON.stringify({side,layout,order,native,nativeFirst,relay,genuine,best:best?{relayId:best.relayId,probability:best.probability,first:best.firstEstimate,second:best.secondEstimate}:null,options:plans.map(p=>({id:p.relayId,p:p.probability}))}));
}
console.log('D06 relay matrix '+JSON.stringify(counts));
assert.equal(counts.observed,232,'relay matrix incomplete');
assert.equal(counts.expanded,48,'expanded relay matrix incomplete');
assert.equal(counts.originalReal,10,'original real-relay matrix incomplete');
assert.equal(counts.originalExact,counts.originalReal,'original real-relay comparison divergence');

console.log('D06 targeted leg observations '+legCount);
assert.equal(legCount,152,'leg probe matrix incomplete');

console.log('D06 isolated ordinary pass '+isolatedMatch+'/'+isolatedPass);
console.log('D06 virtual relay matrix '+JSON.stringify({virtualTotal,virtualProbabilityMatch,virtualActorMatch,virtualExact}));
assert.equal(isolatedPass,24);assert.equal(isolatedMatch,isolatedPass,'ordinary pass approach divergence');
assert.equal(counts.exact,counts.nativeReal,'real relay comparison divergence');

console.log('D06 long range probe '+JSON.stringify({longTotal,longFull,longNoRush,longRestricted}));
assert.equal(longTotal,32,'long range matrix incomplete');
assert.equal(longFull,longTotal,'long range pass divergence');
assert.equal(virtualExact,virtualTotal,'virtual relay comparison divergence');
