import {beginActivation,finishActivation,type ActivationKind} from "./activation.js";
import {executeMoveStep} from "./movement.js";
import {executeBlockAction,executeBlitzBlockWithRush} from "./block-action.js";
import {scheduleBoundary,scheduleEndTurn,type ScheduledState,type SchedulerConfig} from "./scheduler.js";
type ActiveTurn=Extract<ScheduledState,{kind:"turn"}>;
type Skills={dodge:boolean;sureFeet:boolean;sureHands:boolean};
export type ActionCycle={state:ScheduledState;skills:Skills|null};
export type CycleAction=
 | {kind:"activate";playerId:string;activation:ActivationKind}
 | {kind:"move";destination:Parameters<typeof executeMoveStep>[1];options:Parameters<typeof executeMoveStep>[3]}
 | {kind:"block";defenderId:string;options:Parameters<typeof executeBlockAction>[3]}
 | {kind:"rushBlock";defenderId:string;options:Parameters<typeof executeBlitzBlockWithRush>[3]}
 | {kind:"finish"}
 | {kind:"endTurn"};
export function executeCycleAction(c:ActionCycle,action:CycleAction,config:SchedulerConfig):ActionCycle{
 if(c.state.kind!=="turn")throw new Error("active turn required");
 const state:ActiveTurn=c.state,t=state.turn,seed=state.seed;
 if(action.kind==="activate"){
  const turn=beginActivation(t,action.playerId,action.activation);
  const p=turn.match.players.find(p=>p.id===action.playerId)!;
  return {state:{...state,turn},skills:{dodge:p.skills.includes("Dodge"),sureFeet:p.skills.includes("Sure Feet"),sureHands:p.skills.includes("Sure Hands")}};
 }
 if(action.kind==="finish")return {state:{...state,turn:finishActivation(t)},skills:null};
 if(action.kind==="endTurn")return {state:scheduleEndTurn(t,seed,config),skills:null};
 if(!t.activation||!c.skills)throw new Error("activation skill state required");
 const complete=(boundary:Parameters<typeof scheduleBoundary>[0],nextSeed:number,skills:Skills):ActionCycle=>{
  const next=scheduleBoundary(boundary,nextSeed,config);
  return {state:next,skills:next.kind==="turn"&&boundary.kind==="continue"&&next.turn.activation?skills:null};
 };
 if(action.kind==="move"){
  const r=executeMoveStep(t,action.destination,{...c.skills,seed},action.options);
  const {dodge,sureFeet,sureHands}=r.rolls.state;
  return complete(r.boundary,r.seed,{dodge,sureFeet,sureHands});
 }
 if(action.kind==="rushBlock"){
  const r=executeBlitzBlockWithRush(t,action.defenderId,{...c.skills,seed},action.options);
  const {dodge,sureFeet,sureHands}=r.rush.state;
  return complete(r.boundary,r.seed,{dodge,sureFeet,sureHands});
 }
 const r=executeBlockAction(t,action.defenderId,seed,action.options);
 return complete(r.boundary,r.seed,c.skills);
}
// Caller chooses legal actions and supplies tactical facts. No automatic policy,
// implicit end turn, or error recovery. Setup is handled by scheduleKickoff.
