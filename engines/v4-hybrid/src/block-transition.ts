import {assertState,type MatchState,type Player,type Position} from "./state.js";
import {blockDice,type BlockEffect} from "./block.js";
import {planPush} from "./push.js";
import {resolveBounce,resolveThrowIn} from "./ball-resolution.js";
import {resolveInjury,twoD6,classifyInjury,type Injury} from "./injury.js";
import {tackleZones} from "./move-checks.js";
import {chooseFollow,type FollowContext} from "./reactions.js";
export type FollowDecision = (context:{before:MatchState;match:MatchState;attacker:Player;defender:Player;destination:Position;effect:BlockEffect})=>boolean;
export function drefsanteFollow(buildContext:(context:Parameters<FollowDecision>[0])=>FollowContext):FollowDecision {
  return context=>chooseFollow(buildContext(context));
}
export function applyBlock(s:MatchState,attackerId:string,defenderId:string,effect:BlockEffect,seed:number,rain=false,follow:FollowDecision=()=>true){
  let match=s,turnover=false;const events:string[]=[];
  const player=(id:string)=>{const p=match.players.find(p=>p.id===id);if(!p)throw new Error("unknown player");return p;};
  const patch=(id:string,changes:Partial<Player>)=>{match=patchBlockPlayer(match,id,changes);};
  const holds=(id:string)=>blockHolds(match,id);
  const looseAt=(p:Position)=>blockLooseAt(match,p);
  function bounce(at:Position,crowd=false){
    const r=(crowd?resolveThrowIn:resolveBounce)(match,at,seed,rain);seed=r.seed;match={...match,ball:r.ball};events.push(...r.events);
  }
  const att=player(attackerId),def=player(defenderId);
  blockDice(match,att,def);
  if(att.side!==match.activeSide)throw new Error("inactive attacker");
  if(effect.push){
    const steps=planPush(match,att.position!,defenderId);
    for(const step of steps){
      if(step.crowd){
        const had=holds(step.playerId),r=twoD6(seed);seed=r.seed;
        const injury=classifyInjury(r.value,false);
        patch(step.playerId,crowdPatch(injury));
        events.push("crowd:"+step.playerId+":"+injury);
        if(had){match={...match,ball:{kind:"offPitch"}};bounce(step.from,true);}
      }else{
        patch(step.playerId,{position:step.to});events.push("push:"+step.playerId);
        if(looseAt(step.to))bounce(step.to);
      }
    }
    if(steps.length&&shouldFollowBlock(s,match,attackerId,defenderId,def.position!,effect,follow)){
      patch(attackerId,{position:def.position});events.push("followUp");
      if(looseAt(def.position!))bounce(def.position!);
    }
  }
  function knockDown(id:string,mightyBlow=false){
    const p=player(id);if(!p.position)return;
    const had=holds(id),r=resolveInjury(p.av,p.skills.includes("Thick Skull"),seed,mightyBlow);seed=r.seed;
    patch(id,blockInjuryPatch(r.outcome));
    if(p.side===match.activeSide)turnover=true;
    events.push("knockDown:"+id+":"+r.outcome);
    if(had){match={...match,ball:{kind:"loose",position:p.position}};bounce(p.position);}
  }
  if(effect.defenderDown)knockDown(defenderId,att.skills.includes("Mighty Blow"));
  if(effect.attackerDown)knockDown(attackerId);
  assertState(match);return {match,seed,turnover,events};
}
// Default follow preserves existing callers; Drefsante callers must supply real context predicates.

export function followStateFacts(c:Parameters<FollowDecision>[0]){
  const {before,match,attacker,defender,destination,effect}=c;
  const from=attacker.position!;
  const carrier=before.ball.kind==="carried"?before.ball.playerId:null;
  const border=(p:Position)=>p.x===0||p.y===0||p.x===match.width-1||p.y===match.height-1;
  return {
    fromBorder:border(from),toBorder:border(destination),
    defenderCarrier:carrier===defender.id,attackerCarrier:carrier===attacker.id,
    fromZones:tackleZones(match,attacker.side,from),
    toZones:tackleZones(match,attacker.side,destination),
    teamHasBall:carrier!==null&&before.players.some(p=>p.id===carrier&&p.side===attacker.side),
    sameTeam:attacker.side===defender.side,
    attackerStrength:attacker.st,defenderStrength:defender.st,
    attackerBlock:attacker.skills.includes("Block"),attackerDodge:attacker.skills.includes("Dodge"),
    pilingOn:attacker.skills.includes("Piling On"),
    defenderWillBeProne:effect.defenderDown
  };
}
export type FollowRemainingContext=Omit<FollowContext,keyof ReturnType<typeof followStateFacts>>;
export function drefsanteFollowFromState(remaining:(c:Parameters<FollowDecision>[0])=>FollowRemainingContext):FollowDecision{
  return c=>chooseFollow({...remaining(c),...followStateFacts(c)});
}

function patchBlockPlayer(match:MatchState,id:string,changes:Partial<Player>):MatchState{
 return {...match,players:match.players.map(p=>p.id===id?{...p,...changes}:p)};
}
function blockHolds(match:MatchState,id:string){
 return match.ball.kind==="carried"&&match.ball.playerId===id;
}
function blockLooseAt(match:MatchState,p:Position){
 return match.ball.kind==="loose"&&match.ball.position.x===p.x&&match.ball.position.y===p.y;
}
function crowdPatch(injury:Injury):Partial<Player>{
 return {position:null,posture:"prone",availability:injury==="ko"||injury==="cas"?injury:"reserve"};
}
function blockInjuryPatch(outcome:Injury):Partial<Player>{
 return {posture:outcome==="stunned"?"stunned":"prone",...(outcome==="ko"||outcome==="cas"?{position:null,availability:outcome}:{})};
}
function shouldFollowBlock(before:MatchState,match:MatchState,attackerId:string,defenderId:string,destination:Position,effect:BlockEffect,follow:FollowDecision){
 const attacker=match.players.find(p=>p.id===attackerId)!,defender=match.players.find(p=>p.id===defenderId)!;
 return !effect.attackerDown&&attacker.posture==="standing"&&!match.players.some(p=>p.position?.x===destination.x&&p.position.y===destination.y)&&follow({before,match,attacker,defender,destination,effect});
}
