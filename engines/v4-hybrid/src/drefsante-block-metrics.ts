import type {TurnState} from "./activation.js";
import {onPitch,type MatchState,type Player,type Position} from "./state.js";
import {combatMetrics,type CombatMetrics} from "./drefsante-tactical-context.js";
import {distance} from "./move-checks.js";

/** D11: ProbabilitiesTool.getProbabilityToBlock, lines 975–1209.
 * These are the bot's internal estimates, not physical block outcomes.
 * In particular, PutKo includes knockdowns and, in its crowd branch, pushes.
 * The native Pro adjustment assumes a full second attempt; it is deliberately
 * NOT the physical Pro skill roll or a team reroll. */
export type NativeBlockFacts=Readonly<{
 signedDice:number;attackerBlock:boolean;defenderBlock:boolean;defenderDodge:boolean;
 attackerWrestle:boolean;juggernaut:boolean;standFirm:boolean;pro:boolean;
 ballAtAttackerSquare:boolean;attackerHasBall:boolean;crowd:boolean;
 activationProbability:number;gfiProbability:number;foulAppearance:boolean;
 bloodLustProbability?:number;
}>;
export type NativeBlockOdds=Readonly<{turnoverRisk:number;putKo:number;push:number}>;

type Face="down"|"both"|"push"|"stumble"|"skull";
const probabilities:Record<number,readonly number[]>={
 1:[1/6,1/6,1/6,1/6,1/6,1/6],2:[11/36,9/36,7/36,5/36,3/36,1/36],
 3:[91/216,61/216,37/216,19/216,7/216,1/216]
};
export function nativeBlockOdds(f:NativeBlockFacts):NativeBlockOdds{
 const weights=probabilities[Math.abs(f.signedDice)];
 if(!weights||!Number.isInteger(f.signedDice))throw new Error("invalid Drefsante signed dice");
 for(const p of [f.activationProbability,f.gfiProbability,f.bloodLustProbability??1])
  if(!Number.isFinite(p)||p<0||p>1)throw new Error("invalid native block gate");
 const a=f.attackerBlock,b=f.defenderBlock,d=f.defenderDodge,w=f.attackerWrestle&&!f.ballAtAttackerSquare;
 let order:readonly Face[];
 if(f.signedDice>0){
  order=(w&&d)||(a&&(!b||d))?["down","both","stumble","push","push","skull"]:["down","stumble","push","push","both","skull"];
 }else if(w&&d){
  order=f.crowd?["skull","both","stumble","push","push","down"]:["skull","push","push","both","stumble","down"];
 }else if(d&&!b){
  order=f.crowd?["skull","stumble","both","push","push","down"]:["skull","stumble","push","push","both","down"];
 }else if(b&&!d){
  order=["skull","both","push","push","stumble","down"];
 }else if(b&&d){
  order=["skull","both","stumble","push","push","down"];
 }else{
  order=f.crowd?["skull","both","push","push","stumble","down"]:["skull","push","push","both","stumble","down"];
 }
 const p:Record<Face,number>={down:0,both:0,push:0,stumble:0,skull:0};
 for(let i=0;i<order.length;i++)p[order[i]!]+=weights[i]!;
 const act=f.activationProbability*(f.foulAppearance?5/6:1),gfi=f.gfiProbability,k=gfi*act;
 let push=!f.juggernaut&&f.standFirm?0:k*p.push;
 let putKo=k*(b?(d?p.down:p.stumble+p.down):d?p.both+p.down:p.both+p.down+p.stumble);
 let turnoverRisk=(f.bloodLustProbability??1)*(1-gfi+k*(a||f.juggernaut||(w&&!f.attackerHasBall)?p.skull:p.skull+p.both));
 if(f.pro){
  const success=1-turnoverRisk;turnoverRisk=1-(success+turnoverRisk*success);
 }
 if(f.crowd){
  putKo=push+putKo+(f.juggernaut&&b?k*p.both:0);push=0;
 }
 if(f.pro)putKo=putKo+(1-putKo)*putKo;
 return {turnoverRisk,putKo,push};
}

const skill=(p:Player,name:string)=>p.skills.some(s=>s.replace(/ /g,"").toLowerCase()===name.replace(/ /g,"").toLowerCase());
export const hasNativeTackleZone=(p:Player)=>p.position!==null&&p.posture==="standing"&&!p.distracted;
function at(s:MatchState,p:Position){return s.players.find(o=>o.position&&distance(o.position,p)===0);}
/** Native BlockUtilities.getAssisters: Titchy still marks an assister. */
export function nativeBlockAssisters(s:MatchState,own:Player,other:Player,near:Position):readonly Player[]{
 return s.players.filter(h=>{
  if(h.id===own.id||h.side!==own.side||!hasNativeTackleZone(h)||distance(h.position!,near)!==1)return false;
  if(skill(h,"Guard"))return true;
  return !s.players.some(o=>o.side!==h.side&&o.id!==other.id&&hasNativeTackleZone(o)&&distance(o.position!,h.position!)===1);
 });
}
/** Native strength differences are separate from the LUGL signed dice: Horns,
 * standing tackle zones and Guard affect the original tactical comparison. */
export function nativeBlockStrengthValues(s:MatchState,a:Player,b:Player,from:Position,blitz:boolean):{attacker:number;defender:number}{
 if(!a.position||!b.position||a.side===b.side||distance(from,b.position)!==1)throw new Error("invalid native block geometry");
 return {attacker:a.st+(blitz&&skill(a,"Horns")?1:0)+nativeBlockAssisters(s,a,b,b.position).length,defender:b.st+nativeBlockAssisters(s,b,a,from).length};
}
export function nativeSignedDice(A:number,B:number):number{
 return A===B?1:(A>B?1:-1)*(Math.max(A,B)>2*Math.min(A,B)?3:2);
}
export function nativeBlockStrength(s:MatchState,a:Player,b:Player,from:Position,blitz:boolean):{signedDice:number;difference:number}{
 const {attacker:A,defender:B}=nativeBlockStrengthValues(s,a,b,from,blitz);
 return {signedDice:nativeSignedDice(A,B),difference:A-B};
}
/** Lrb6Rules.getIsPushingOutOfPitch uses its own empty push-square test,
 * not the physical V4 chain push outcome. */
export function nativeCrowdEstimate(s:MatchState,a:Player,b:Player,from:Position,blitz:boolean):boolean{
 const p=b.position;if(!p)throw new Error("missing native defender position");
 if(p.x!==0&&p.x!==s.width-1&&p.y!==0&&p.y!==s.height-1)return false;
 const dx=p.x-from.x,dy=p.y-from.y;
 const neighbours:Position[]=[];
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)if(x||y){const q={x:p.x+x,y:p.y+y};if(onPitch(s,q))neighbours.push(q);}
 if(skill(b,"Side Step")&&!skill(a,"Grab")&&neighbours.some(q=>!at(s,q)))return false;
 // With the null presenter, Grab alone does not choose an arbitrary empty
 // square; only Side Step does so. Side Step and Grab cancel each other.
 const push=neighbours.filter(q=>dx===0?q.y===p.y+dy:dy===0?q.x===p.x+dx:q.x!==from.x&&q.y!==from.y);
 return !push.some(q=>!at(s,q));
}

export type NativeCombatOptions=Readonly<{blizzard?:boolean;gfi?:boolean;proUsed?:boolean;sureFeetUsed?:boolean;activationProbability?:number;bloodLustProbability?:number}>;
/** Snapshot adapter for ordinary block and blitz estimates; optional native
 * activation/skill state is explicit, never inferred from projected outcomes.
 * This adapter models ordinary strikes only; specialized Stab and Multiple
 * Block must be sent to their own methods by the caller. Chainsaw and Ball
 * and Chain are rejected because their default strike is specialized. */
export function estimateNativeCombat(t:TurnState,attacker:Player,defender:Player,from:Position,blitz:boolean,options:NativeCombatOptions={}):NativeBlockOdds&CombatMetrics&{signedDice:number;difference:number;crowd:boolean}{
 if(["Chainsaw","Ball and Chain"].some(name=>skill(attacker,name)))throw new Error("special combat requires its own Drefsante branch");
 const started=t.activation?.playerId===attacker.id&&t.activation.traitRollsDone===true;

 // Native ordinary block estimates retain the failed-Dauntless dice branch;
 // verified against the extended 120-case native matrix.
 const s=t.match,{signedDice,difference}=nativeBlockStrength(s,attacker,defender,from,blitz);
 const crowd=nativeCrowdEstimate(s,attacker,defender,from,blitz);
 const b=s.ball,ball=b.kind==="loose"?b.position:b.kind==="carried"?s.players.find(p=>p.id===b.playerId)?.position:undefined;
 const hasBall=s.ball.kind==="carried"&&s.ball.playerId===attacker.id;
 let activation=1;
 if(!started){
 if(skill(attacker,"Bone Head"))activation*=5/6;
 if(skill(attacker,"Really Stupid")){
  const supported=!!attacker.position&&s.players.some(p=>p.id!==attacker.id&&p.side===attacker.side&&p.position!==null&&p.posture==="standing"&&!skill(p,"Really Stupid")&&distance(p.position,attacker.position!)===1);
  activation*=supported?5/6:1/2;
 }
 if(skill(attacker,"Wild Animal"))activation*=.5;
 if(attacker.posture==="prone"){
  if(skill(attacker,"Jump Up"))activation*=Math.max(1,Math.min(5,attacker.ag+2))/6;
  if(attacker.ma<3)activation*=.5;
 }
 }
 if(options.activationProbability!==undefined)activation=options.activationProbability;
 const gfi=options.gfi?(skill(attacker,"Sure Feet")&&!options.sureFeetUsed?(options.blizzard?32/36:35/36):(options.blizzard?2/3:5/6)):1;
 const odds=nativeBlockOdds({signedDice,attackerBlock:skill(attacker,"Block"),defenderBlock:skill(defender,"Block"),defenderDodge:skill(defender,"Dodge")&&!skill(attacker,"Tackle"),attackerWrestle:skill(attacker,"Wrestle"),juggernaut:blitz&&skill(attacker,"Juggernaut"),standFirm:skill(defender,"Stand Firm"),pro:skill(attacker,"Pro")&&!options.proUsed,ballAtAttackerSquare:!!ball&&!!attacker.position&&distance(ball,attacker.position)===0,attackerHasBall:hasBall,crowd,activationProbability:activation,gfiProbability:gfi,foulAppearance:skill(defender,"Foul Appearance"),bloodLustProbability:blitz?1:options.bloodLustProbability??nativeBloodLustProbability(t,attacker,from)});
 return {...odds,...combatMetrics(odds.turnoverRisk,odds.putKo),signedDice,difference,crowd};
}

/** Native ProbabilitiesTool.getProbabilityToSuccessBloodLust and lambda$0. */
export function nativeBloodLustProbability(t:TurnState,a:Player,from:Position):number{
 if(!skill(a,"Blood Lust")||(t.activation?.playerId===a.id&&t.activation.traitRollsDone))return 1;
 const s=t.match;
 return s.players.some(p=>p.id!==a.id&&p.side===a.side&&p.position&&distance(p.position,from)===1&&p.rosterType==="Thrall"&&!(s.ball.kind==="carried"&&s.ball.playerId===p.id))?1:5/6;
}
