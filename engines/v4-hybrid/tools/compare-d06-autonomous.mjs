import fs from 'node:fs';
import assert from 'node:assert/strict';
import {receiverFixture,autonomousReceiverFixture} from './d06-fixture.mjs';
import {createReceiverAwareDispatcher} from '/tmp/r5-receiver/receiver-decision-stage.js';
import {nativeTeamTouchdownProposal,nativeSimplestLastTurnPass} from '/tmp/r5-receiver/receiver-autonomous-decision.js';
import {optimalReceiverPassApproaches} from '/tmp/r5-receiver/receiver-pass.js';
import {optimalReceiverHandoffApproaches} from '/tmp/r5-receiver/receiver-handoff.js';
import {ReachCache} from '/tmp/r5-receiver/reach-cache.js';
import {hasNativeTackleZone} from '/tmp/r5-receiver/drefsante-block-metrics.js';
import {acceptsCarrierTouchdown} from '/tmp/r5-receiver/drefsante-tactical-context.js';
const counts={original:{n:0,kind:0,actor:0,targetTotal:0,target:0,path:0,behavior:0,scoreTotal:0,score:0},expanded:{n:0,kind:0,actor:0,targetTotal:0,target:0,path:0,behavior:0,scoreTotal:0,score:0},threshold:{n:0,kind:0,actor:0,targetTotal:0,target:0,path:0,behavior:0,scoreTotal:0,score:0},simpleOriginal:{n:0,kind:0,targetTotal:0,target:0,path:0},simpleExpanded:{n:0,kind:0,targetTotal:0,target:0,path:0}};
const identity=(_t,s)=>s;
let loggedScore;
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 const logged=line.match(/Best Probability to TD = ([0-9.Ee+-]+)/);
 if(logged)loggedScore=Number(logged[1]);
 if(line.startsWith('D068_REPEAT|')||line.startsWith('D067_UNSUPPORTED|'))loggedScore=undefined;
 if(!line.startsWith('D067_NATIVE|')&&!line.startsWith('D069_NATIVE|')&&!line.startsWith('D069_THRESHOLD|'))continue;
 const [tag,method,sideText,layoutText,turnText,initialized,thresholdText,,actor,path,details,general]=line.split('|');
 const nativeScore=loggedScore;loggedScore=undefined;
 const thresholdProbe=tag==='D069_THRESHOLD',expanded=tag==='D069_NATIVE'||thresholdProbe,side=Number(sideText),layout=Number(layoutText),turn=Number(turnText);
 assert.equal(initialized,'true');
 const {t,options}=expanded?autonomousReceiverFixture(side,layout):receiverFixture(side,layout);
 const state={...t,match:{...t.match,turns:[turn,turn]}},cache=new ReachCache();
 const type=details.match(/getType=([^,]+)/)?.[1]??'-';
 const nativeKind=type==='MOVING_TO_GIVE_BALL'?'handoff':type==='MOVING_TO_THROW_BALL_AND_PASS'?'pass':type==='MOVE_AND_FINISH'?'move':'-';
 const nativePath=path==='-'?[]:path.split(',').map(Number);
 const index=q=>q.y*t.match.width+q.x;
 const isTransfer=nativeKind==='pass'||nativeKind==='handoff';
 const nativeTarget=isTransfer?t.match.players.find(p=>p.position&&index(p.position)===nativePath.at(-1))?.id:undefined;
 const actorPath=action=>{
  if(!action||action.kind==='endTurn')return [];
  const p=t.match.players.find(p=>p.id===action.playerId);
  return [index(p.position),...action.path.map(e=>index(e.destination)),...('targetId' in action?[index(t.match.players.find(p=>p.id===action.targetId).position)]:[])];
 };
 if(method==='doSimplestPassLastTurn'){
  const c=counts[expanded?'simpleExpanded':'simpleOriginal'],v4=nativeSimplestLastTurnPass(state,options,cache)?.action;
  const kindMatch=(v4?.kind??'-')===nativeKind,targetMatch=!isTransfer||v4?.targetId===nativeTarget,pathMatch=JSON.stringify(actorPath(v4))===JSON.stringify(nativePath);
  c.n++;if(kindMatch)c.kind++;if(isTransfer){c.targetTotal++;if(targetMatch)c.target++;}if(pathMatch)c.path++;
  if(!kindMatch||!targetMatch||!pathMatch)console.log('D069_SIMPLE_DIFF '+JSON.stringify({expanded,side,layout,turn,nativeKind,nativeTarget,nativePath,v4,actualPath:actorPath(v4)}));
  continue;
 }
 const c=counts[thresholdProbe?'threshold':expanded?'expanded':'original'],proposal=nativeTeamTouchdownProposal(state,options,cache);
 let reserved=[],selectedProposal;
 const deps={availableActorIds:()=>state.match.players.filter(p=>p.side===side&&!p.used&&p.position&&p.posture!=='stunned').map(p=>p.id),
  cleanCache:()=>{},ownBeforeCarrier:[],ownAfterCarrier:[],
  carrier:{minimumTouchdownProbability:()=>Number(thresholdText),boardInputs:()=>({activationCanFail:false,lastTeamToPlay:turn===8,checkDiagonal:true,threat:{safeTouchdownAccessible:false,inOpposingTackleZone:false,blockProbability:0,nextOpposingCarrierBlockProbability:0}}),
   prepareThrall:identity,prepareRisk:identity,throwCarrier:identity,lastTurnPass:identity,finishTouchdown:(_t,s,p)=>{selectedProposal=p;reserved=[...s.exclusions.getExceptions()].sort();return {...s,action:p.action};}},
  protection:{minimumPathProbability:.95,supporterEligible:hasNativeTackleZone,opponentEligible:hasNativeTackleZone,blockOptions:()=>({})},
  opponent:identity,fallback:(_t,s)=>({...s,action:{kind:'endTurn'}}),modifyForBloodLust:(_t,s)=>s.action,
  receiverPreparation:{threshold:()=>undefined},receiverTransfer:{weather:()=>options},preparationPlacement:'after-carrier'};
 const v4=createReceiverAwareDispatcher(deps,cache)(state),kind=v4.kind==='endTurn'?'-':v4.kind,kindMatch=kind===nativeKind;
 const actorMatch=(v4.playerId??'-')===actor,targetMatch=!isTransfer||v4.targetId===nativeTarget;
 const actualPath=actorPath(v4),pathMatch=JSON.stringify(actualPath)===JSON.stringify(nativePath);
 const handoffSupported=nativeKind==='handoff'&&nativeTarget&&optimalReceiverHandoffApproaches(state,nativeTarget,options,cache,true).some(a=>JSON.stringify(actorPath(a.action))===JSON.stringify(nativePath));
 const passSupported=nativeKind==='pass'&&nativeTarget&&optimalReceiverPassApproaches(state,nativeTarget,options,cache,true).some(a=>JSON.stringify(actorPath(a.action))===JSON.stringify(nativePath));
 const behavior=kindMatch&&actorMatch&&targetMatch&&(pathMatch||handoffSupported||passSupported);
 c.n++;if(kindMatch)c.kind++;if(actorMatch)c.actor++;if(isTransfer){c.targetTotal++;if(targetMatch)c.target++;}if(pathMatch)c.path++;if(behavior)c.behavior++;
 const scoreMatch=nativeScore===undefined||Math.abs((proposal?.probability??0)-nativeScore)<=1e-8;
 if(nativeScore!==undefined){c.scoreTotal++;if(scoreMatch)c.score++;}
 console.log('D069_DECISION '+JSON.stringify({expanded,side,layout,turn,threshold:Number(thresholdText),nativeKind,actor,nativeTarget,nativePath,nativeScore,proposal:proposal?{receiver:proposal.playerId,p:proposal.probability,acq:proposal.acquisitionProbability,move:proposal.scoringMovementProbability,first:proposal.action}:null,actual:v4,actualPath,behavior,scoreMatch,reserved,nativeReserved:general,selected:!!selectedProposal}));
}
// Illegal native No Hands targets are tracked independently from executable equivalence.
console.log('D069 autonomous comparison '+JSON.stringify(counts));
assert.equal(counts.original.n,120);assert.equal(counts.simpleOriginal.n,40);
assert.equal(counts.expanded.n,52);assert.equal(counts.simpleExpanded.n,52);
assert.equal(counts.original.behavior,counts.original.n,'original autonomous dispatcher divergence');
assert.equal(counts.simpleOriginal.path,counts.simpleOriginal.n,'original autonomous simple pass divergence');
assert.equal(counts.expanded.score,counts.expanded.scoreTotal,'joint scoring probability divergence');
assert.equal(counts.expanded.behavior,counts.expanded.n,'expanded executable decision divergence');
assert.equal(counts.threshold.n,10);assert.equal(counts.threshold.kind,10);assert.equal(counts.threshold.actor,10);assert.equal(counts.threshold.target,counts.threshold.targetTotal);
assert.equal(counts.simpleExpanded.target,22,'legal fallback target regression');
