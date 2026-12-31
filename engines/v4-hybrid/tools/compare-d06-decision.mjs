import fs from 'node:fs';
import assert from 'node:assert/strict';
import {receiverFixture} from './d06-fixture.mjs';
import {ReachCache} from '/tmp/r5-receiver/reach-cache.js';
import {DrefsanteDecisionExclusions} from '/tmp/r5-receiver/drefsante-action-availability.js';
import {dispatchNativeTactics} from '/tmp/r5-receiver/drefsante-dispatch.js';
import {tacticalContext} from '/tmp/r5-receiver/drefsante-tactical-context.js';
import {createReceiverPreparationStage,createReceiverTransferStage,createReceiverAwareDispatcher,selectReceiverDecision} from '/tmp/r5-receiver/receiver-decision-stage.js';
import {optimalReceiverHandoffApproaches} from '/tmp/r5-receiver/receiver-handoff.js';
import {chooseReceiverPass,optimalReceiverPassApproaches} from '/tmp/r5-receiver/receiver-pass.js';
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

 // Native action selection observations, distinct from the integration gates.
 // The target policy here is explicitly the tested final receiver r; the
 // native method is free to choose other receivers. Do not equate matches on
 // type/actor with ordered path parity or claim this is the native policy.
 const differential={observed:0,turn4:0,turn8:0,actualTransfers:0,actionType:0,actor:0,targetTotal:0,target:0,orderedPath:0,full:0,simpleObserved:0,simpleInactive:0,simpleActive:0,simpleTarget:0,simplePath:0,passTotal:0,passExact:0,handoffTotal:0,handoffExact:0,passSupported:0,handoffSupported:0,simpleSupported:0};
 for(const raw of fs.readFileSync(process.argv[3],'utf8').split(/\r?\n/)){
  if(!raw.startsWith('D067_NATIVE|'))continue;
  const [,method,sideText,layoutText,turnText,initialized,thresholdText,,actor,path,details]=raw.split('|');
  assert.equal(initialized,'true');
  const side=Number(sideText),layout=Number(layoutText),turn=Number(turnText),{t,options}=receiverFixture(side,layout);
  const state={...t,match:{...t.match,turns:[turn,turn]}};
  const type=details.match(/getType=([^,]+)/)?.[1]??'-';
  const nativeKind=type==='MOVING_TO_GIVE_BALL'?'handoff':type==='MOVING_TO_THROW_BALL_AND_PASS'?'pass':type==='MOVE_AND_FINISH'?'move':'-';
  const nativePath=path==='-'?[]:path.split(',').map(Number);
  const index=q=>q.y*t.match.width+q.x;
  const nativeTarget=nativeKind==='pass'||nativeKind==='handoff'?t.match.players.find(p=>p.position&&index(p.position)===nativePath.at(-1))?.id:undefined;
  const actorPath=action=>{
   if(!action||action.kind==='endTurn')return [];
   const p=t.match.players.find(p=>p.id===action.playerId);
   return [index(p.position),...action.path.map(e=>index(e.destination)),...('targetId' in action?[index(t.match.players.find(p=>p.id===action.targetId).position)]:[])];
  };
  const equivalentApproaches=(target,kind)=>{
   if(!target||kind!=='pass'&&kind!=='handoff')return [];
   const cache=new ReachCache();
   return (kind==='pass'?optimalReceiverPassApproaches(state,target,options,cache,true):optimalReceiverHandoffApproaches(state,target,options,cache,true)).map(a=>actorPath(a.action));
  };
  if(method==='doSimplestPassLastTurn'){
   differential.simpleObserved++;
   if(turn!==8){assert.equal(nativeKind,'-');differential.simpleInactive++;continue;}
   assert.equal(nativeKind,'pass');differential.simpleActive++;
   const cache=new ReachCache();
   const passes=t.match.players.filter(p=>p.side===side&&p.id!=='a').map(p=>chooseReceiverPass(state,p.id,options,cache)).filter(Boolean).sort((a,b)=>b.probability-a.probability);
   const v4=passes[0]?.action;
   if(v4?.targetId===nativeTarget)differential.simpleTarget++;
   if(JSON.stringify(actorPath(v4))===JSON.stringify(nativePath))differential.simplePath++;
   const equalPaths=equivalentApproaches(nativeTarget,'pass');
   const supported=equalPaths.some(p=>JSON.stringify(p)===JSON.stringify(nativePath));
   if(supported)differential.simpleSupported++;
   console.log('D067_SIMPLE_DIFF '+JSON.stringify({side,layout,nativeTarget,nativePath,v4,actualPath:actorPath(v4),supported,equalOrigins:[...new Set(equalPaths.map(p=>p.at(-2)))].sort((a,b)=>a-b)}));
   continue;
  }
  assert.equal(method,'movePlayerWithBall');
  differential.observed++;differential[turn===8?'turn8':'turn4']++;
  // Comparative probe of the composed V4, with explicit target/threshold
  // inputs; this does not assert an unmeasured reference target policy.
  const deps={availableActorIds:()=>['a'],cleanCache:()=>{},ownBeforeCarrier:[],ownAfterCarrier:[],
   carrier:{boardInputs:()=>({activationCanFail:false,lastTeamToPlay:turn===8,checkDiagonal:true,threat:{safeTouchdownAccessible:false,inOpposingTackleZone:false,blockProbability:0,nextOpposingCarrierBlockProbability:0}}),
    prepareThrall:identity,prepareRisk:identity,throwCarrier:identity,lastTurnPass:identity,finishTouchdown:(_t,s,p)=>({...s,action:p.action})},
   protection:{minimumPathProbability:.95,supporterEligible:hasNativeTackleZone,opponentEligible:hasNativeTackleZone,blockOptions:()=>({})},
   opponent:identity,fallback:(_t,s)=>({...s,action:{kind:'endTurn'}}),modifyForBloodLust:(_t,s)=>s.action,
   receiverPreparation:{threshold:()=>undefined},receiverTransfer:{request:()=>turn===8?{receiverId:'r',threshold:.01,strict:true}:undefined,weather:()=>options},preparationPlacement:'after-carrier'};
  const v4=createReceiverAwareDispatcher(deps)(state),typeMatch=v4.kind===nativeKind,actorMatch=v4.playerId===actor;
  const isTransfer=nativeKind==='pass'||nativeKind==='handoff';
  if(isTransfer){differential.actualTransfers++;differential.targetTotal++;if(v4.targetId===nativeTarget)differential.target++;}
  const pathMatch=JSON.stringify(actorPath(v4))===JSON.stringify(nativePath);
  const equalPaths=isTransfer?equivalentApproaches(nativeTarget,nativeKind):[];
  const supported=isTransfer&&equalPaths.some(p=>JSON.stringify(p)===JSON.stringify(nativePath));
  if(isTransfer){
   differential[nativeKind+'Total']++;
   if(pathMatch)differential[nativeKind+'Exact']++;
   if(supported)differential[nativeKind+'Supported']++;
  }
  if(typeMatch)differential.actionType++;if(actorMatch)differential.actor++;if(pathMatch)differential.orderedPath++;
  if(typeMatch&&actorMatch&&(!isTransfer||v4.targetId===nativeTarget)&&pathMatch)differential.full++;
  console.log('D067_CARRIER_DIFF '+JSON.stringify({side,layout,turn,threshold:Number(thresholdText),nativeKind,actor,nativeTarget,nativePath,v4,actualPath:actorPath(v4),typeMatch,actorMatch,pathMatch,supported,equalOrigins:[...new Set(equalPaths.map(p=>p.at(-2)))].sort((a,b)=>a-b)}));
 }
 console.log('D067 native action differential '+JSON.stringify(differential));
 assert.equal(differential.observed,120);
 assert.equal(differential.turn4,60);assert.equal(differential.turn8,60);
 assert.equal(differential.actualTransfers,48);
 assert.equal(differential.simpleObserved,40);
 assert.equal(differential.simpleInactive,20);assert.equal(differential.simpleActive,20);
 // Preserve raw divergences as a measured, explicit qualification boundary.

 // Regression guards: exact release approach for passes, equivalent complete
 // ordered paths for handoffs. The native handoff tie can vary on fresh boards.
 assert.equal(differential.actionType,differential.observed);
 assert.equal(differential.actor,differential.observed);
 assert.equal(differential.target,differential.targetTotal);
 assert.equal(differential.passExact,differential.passTotal);
 assert.equal(differential.simpleTarget,differential.simpleActive);
 assert.equal(differential.simplePath,differential.simpleActive);
 assert.equal(differential.handoffSupported,differential.handoffTotal);
 assert.equal(differential.passSupported,differential.passTotal);
 assert.equal(differential.simpleSupported,differential.simpleActive);
 const repeated=new Map();
 let repeatRows=0,repeatSupported=0;
 for(const raw of fs.readFileSync(process.argv[3],'utf8').split(/\r?\n/)){
  if(!raw.startsWith('D068_REPEAT|'))continue;
  const [,method,sideText,layoutText,turnText,initialized,thresholdText,flag,actor,path,details]=raw.split('|');
  assert.equal(method,'movePlayerWithBall');assert.equal(turnText,'8');assert.equal(initialized,'true');
  assert.equal(Number(thresholdText),.95);assert.equal(flag,'false');assert.equal(actor,'a');
  assert.ok(details.includes('getType=MOVING_TO_GIVE_BALL'));
  const side=Number(sideText),layout=Number(layoutText),key=side+'|'+layout;
  let group=repeated.get(key);
  if(!group){
   const {t,options}=receiverFixture(side,layout);
   const state={...t,match:{...t.match,turns:[8,8]}};
   const best=rankReceiverTransfers(state,'r',options)[0];
   assert.equal(best.first.kind,'handoff');
   const index=q=>q.y*t.match.width+q.x;
   const source=state.match.players.find(p=>p.id===best.first.playerId),target=state.match.players.find(p=>p.id===best.first.targetId);
   const paths=optimalReceiverHandoffApproaches(state,target.id,options,new ReachCache(),true);
   const admissible=new Set(paths.map(p=>[index(source.position),...p.action.path.map(e=>index(e.destination)),index(target.position)].join(',')));
   const selected=[index(source.position),...best.first.path.map(e=>index(e.destination)),index(target.position)].join(',');
   assert.ok(admissible.has(selected));
   group={admissible,selected,observed:new Set(),count:0};
   repeated.set(key,group);
  }
  group.observed.add(path);group.count++;repeatRows++;
  if(group.admissible.has(path))repeatSupported++;
 }
 const repeatSummary=[...repeated].map(([key,g])=>({key,count:g.count,distinct:g.observed.size,admissible:g.admissible.size,selectedObserved:g.observed.has(g.selected)}));
 console.log('D068 handoff repeated native '+JSON.stringify({repeatRows,repeatSupported,groups:repeatSummary}));
 assert.equal(repeated.size,6);assert.equal(repeatRows,48);assert.equal(repeatSupported,repeatRows,'native handoff outside independently computed optimal path set');
 assert.ok(repeatSummary.some(g=>g.distinct>1),'native handoff path variability not observed');
