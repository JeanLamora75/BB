import type {TurnState} from "./activation.js";
import {skill,patch,specialRetry} from "./drefsante-special-physical.js";
import {replayBloodLustRoll} from "./drefsante-bloodlust-physical.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
import {distance} from "./move-checks.js";

/** D07 activation gate. Losing an action is not a turnover. The four checks
 * are evaluated in order, even after an earlier failure; Blood Lust is last. */
export function replayDrefsanteActivationTraits(t:TurnState,requiresMovement:boolean,draw:SelectiveDraw,facts?:OrdinaryRerollFacts){
 const action=t.activation;if(!action)throw new Error("activation required");
 const id=action.playerId;let turn=t,ok=true;
 const actor=()=>turn.match.players.find(p=>p.id===id)!;
 const update=(change:Parameters<typeof patch>[2])=>{turn={...turn,match:patch(turn.match,id,change)};};
 if(action.traitRollsDone)return {turn,ok:true};
 const initial=actor();
 // A previously hypnotized player recovers on activation; Bone Head/Really
 // Stupid keep their own flags until their corresponding new roll.
 if(initial.distracted)update({distracted:!!initial.boneHeadActive||!!initial.reallyStupidActive});
 const roll=(threshold:number)=>{
  const failure=(threshold-1)/6;let passed=draw([failure,1-failure])===1;
  if(!passed){const r=specialRetry(turn,actor(),draw,facts);turn=r.turn;if(r.retry)passed=draw([failure,1-failure])===1;}
  return passed;
 };
 if(skill(actor(),"BoneHead")){const passed=roll(2);update({boneHeadActive:!passed,distracted:!passed||!!actor().reallyStupidActive});if(!passed)ok=false;}
 if(skill(actor(),"ReallyStupid")){
  const a=actor(),supported=!!a.position&&turn.match.players.some(q=>q.id!==id&&q.side===a.side&&q.position&&q.posture==="standing"&&!skill(q,"ReallyStupid")&&distance(a.position!,q.position)===1);
  const passed=roll(supported?2:4);update({reallyStupidActive:!passed,distracted:!passed||!!actor().boneHeadActive});if(!passed)ok=false;
 }
 if(skill(actor(),"WildAnimal")&&!roll(action.kind==="block"||action.kind==="blitz"?2:4))ok=false;
 if(skill(actor(),"TakeRoot")&&!actor().rooted){const passed=roll(2);update({rooted:!passed});if(!passed&&requiresMovement)ok=false;}
 turn={...turn,activation:{...turn.activation!,traitRollsDone:true}};
 turn=replayBloodLustRoll(turn,draw,facts);
 if(!ok)update({used:true});
 return {turn,ok};
}
