import fs from 'node:fs';
import assert from 'node:assert/strict';
import {receiverFixture} from './d06-fixture.mjs';
import {ReachCache} from '/tmp/r5-receiver/reach-cache.js';
import {DrefsanteDecisionExclusions} from '/tmp/r5-receiver/drefsante-action-availability.js';
import {dispatchNativeTactics} from '/tmp/r5-receiver/drefsante-dispatch.js';
import {tacticalContext} from '/tmp/r5-receiver/drefsante-tactical-context.js';
import {createReceiverPreparationStage,createReceiverTransferStage,createReceiverAwareDispatcher,selectReceiverDecision} from '/tmp/r5-receiver/receiver-decision-stage.js';
import {rankReceiverTransfers} from '/tmp/r5-receiver/receiver-transfer-arbitration.js';
import {projectLuglMacro} from '/tmp/r5-receiver/lugl-macro-projection.js';
import {hasNativeTackleZone} from '/tmp/r5-receiver/drefsante-block-metrics.js';
const ids=s=>[...s].sort().join(',');
const identity=(_t,s)=>s;
function run(t,stage,seed=()=>{}){
 let captured,lower=0,final=0;
 const action=dispatchNativeTactics(t,{availableActorIds:()=>['a'],cleanCache:()=>{},
  own:(t,s)=>{seed(s);captured=stage(t,s);return captured;},
  opponent:(_t,s)=>{lower++;return s;},fallback:(_t,s)=>({...s,action:{kind:'endTurn'}}),
  modifyForBloodLust:(_t,s)=>{final++;return s.action;}});
 assert.equal(final,1);
 return {action,captured,lower};
}
const counts={preparation:0,preparationExact:0,transfer:0,transferEmitted:0,transferDeclined:0,relayReplay:0,relayContinued:0,relayClosed:0};
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(line.startsWith('D06_OBS|')){
  const [,sideText,layoutText,thresholdText,,,actor,path,general,block,receive]=line.split('|');
  const side=Number(sideText),layout=Number(layoutText),threshold=Number(thresholdText),{t,r}=receiverFixture(side,layout);
  const dec=run(t,createReceiverPreparationStage({threshold:()=>threshold}),s=>{
   if(layout===36)s.exclusions.addException(r,'existing');
   if(layout===37)s.exclusions.addExceptionButNotForReceive(r,'existing');
   if(layout===38)s.exclusions.addExceptionButNotForBlock(r,'existing');
  });
  const a=dec.captured.action,ex=dec.captured.exclusions;
  const actualActor=a?.playerId??'-',p=t.match.players.find(p=>p.id===actualActor);
  const index=q=>q.y*t.match.width+q.x;
  const actualPath=a?[index(p.position),...a.path.map(e=>index(e.destination))].join(','):'-';
  const actual=[actualActor,actualPath,ids(ex.getExceptions()),ids(ex.getExceptionsExceptBlock()),ids(ex.getExceptionsExceptReceive())];
  const expected=[actor,path,general,block,receive];
  counts.preparation++;
  const same=JSON.stringify(actual)===JSON.stringify(expected);
  if(same)counts.preparationExact++;
  else console.log('D067_PREPARATION_DIFF '+JSON.stringify({side,layout,threshold,actual,expected}));
  assert.equal(dec.lower,a?0:1);
  continue;
 }
 const f=line.split('|'),special=f[0]==='D06_SPECIAL';
 if(!(f[0]==='D06_CATCH'&&f[4]==='r'||special)||f[3]!=='getProbabilityToCatchBall')continue;
 const side=Number(f[1]),layout=Number(f[2]),{t,r,options}=receiverFixture(side,layout),cache=new ReachCache();
 const request={receiverId:r.id,threshold:0,strict:true};
 const best=rankReceiverTransfers(t,r.id,options,cache)[0];
 const stage=createReceiverTransferStage({request:()=>request,weather:()=>options},cache);
 const dec=run(t,stage);
 assert.deepEqual(dec.captured.action,best?.first);
 assert.equal(dec.lower,best?0:1);
 counts.transfer++;if(best)counts.transferEmitted++;else counts.transferDeclined++;
 const blocked=run(t,stage,s=>s.exclusions.getExceptions().add(r.id));
 assert.equal(blocked.captured.action,undefined);
 const exhausted={...t,resources:{...t.resources,pass:false,handoff:false}};
 assert.equal(run(exhausted,stage).captured.action,undefined);
 if(best){
  const at={...request,threshold:best.probability};
  assert.equal(run(t,createReceiverTransferStage({request:()=>at,weather:()=>options},cache)).captured.action,undefined);
  assert.deepEqual(run(t,createReceiverTransferStage({request:()=>({...at,strict:false}),weather:()=>options},cache)).captured.action,best.first);
 }
}
assert.equal(counts.preparation,270);assert.equal(counts.preparationExact,270,'native preparation integration divergence');
assert.equal(counts.transfer,184);
const facts=()=>({onBall:false,nextBall:false,context:'ordinary',throwTeamMate:false});
const physical={facts,rushFacts:facts(),surf:true,follow:()=>true};
for(const side of [0,1])for(const layout of [89,90,98,99]){
 const {t,options}=receiverFixture(side,layout);
 const stage=createReceiverTransferStage({request:()=>({receiverId:'r',threshold:0,strict:true}),weather:()=>options});
 const best=rankReceiverTransfers(t,'r',options)[0];
 if(!best?.relay)continue;
 const first=run(t,stage).action;
 assert.deepEqual(first,best.first);
 const outcomes=projectLuglMacro(t,first,physical).outcomes;
 counts.relayReplay++;
 let success=0;
 for(const o of outcomes){
  const next=o.state.turn;
  const state={context:tacticalContext(next),exclusions:new DrefsanteDecisionExclusions()};
  const continuation=stage(next,state).action;
  if(o.state.boundary?.kind!=='continue'){
   assert.equal(continuation,undefined);counts.relayClosed++;continue;
  }
  if(next.match.ball.kind==='carried'&&next.match.ball.playerId===best.relay.relayId){
   assert.equal(next.resources[first.kind],false);
   assert.ok(continuation);assert.equal(continuation.playerId,best.relay.relayId);
   assert.notEqual(continuation.kind,first.kind);assert.equal(continuation.targetId,'r');
   success++;counts.relayContinued++;
  }
 }
 assert.ok(success,'reference relay fixture has no physical success branch');
}
assert.ok(counts.relayReplay>0&&counts.relayContinued>0&&counts.relayClosed>0);
for(const side of [0,1]){
 const {t,options}=receiverFixture(side,89);
 const turns=side===0?[8,7]:[7,8],last={...t,match:{...t.match,turns}};
 const calls=[];
 const transfer={request:()=>{calls.push('transfer');return {receiverId:'r',threshold:0,strict:true};},weather:()=>options};
 const deps={availableActorIds:()=>['a'],cleanCache:()=>{},ownBeforeCarrier:[],ownAfterCarrier:[],
  carrier:{boardInputs:()=>({activationCanFail:false,lastTeamToPlay:true,checkDiagonal:true,threat:{safeTouchdownAccessible:false,inOpposingTackleZone:false,blockProbability:0,nextOpposingCarrierBlockProbability:0}}),
   prepareThrall:(_t,s)=>{calls.push('thrall');return s;},prepareRisk:identity,
   throwCarrier:(_t,s)=>{calls.push('throw');return s;},lastTurnPass:(_t,s)=>{calls.push('fallback-pass');return s;},
   finishTouchdown:(_t,s,p)=>({...s,action:p.action})},
  protection:{minimumPathProbability:.95,supporterEligible:hasNativeTackleZone,opponentEligible:hasNativeTackleZone,blockOptions:()=>({})},
  opponent:identity,fallback:(_t,s)=>({...s,action:{kind:'endTurn'}}),modifyForBloodLust:(_t,s)=>s.action,
  receiverPreparation:{threshold:()=>undefined},receiverTransfer:transfer,preparationPlacement:'after-carrier'};
 assert.deepEqual(createReceiverAwareDispatcher(deps)(last),rankReceiverTransfers(last,'r',options)[0].first);
 assert.deepEqual(calls,['throw','transfer']);
 const near=receiverFixture(side,1).t;
 const score={...near,match:{...near.match,turns,players:near.match.players.map(p=>p.id==='a'?{...p,position:{x:side===0?24:1,y:6}}:p)}};
 calls.length=0;
 const action=createReceiverAwareDispatcher(deps)(score);
 assert.equal(action.kind,'move');assert.equal(action.playerId,'a');assert.equal(action.path.at(-1).destination.x,side===0?25:0);
 assert.ok(!calls.includes('transfer'),'certain touchdown must precede D06 transfer');
}
console.log('D067 dispatcher qualification '+JSON.stringify(counts));
