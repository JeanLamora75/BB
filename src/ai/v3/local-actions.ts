import {coords,neighbors,SKILLS} from '../../index.js';
import {blockPlan,type BlockPlan} from '../../match/block.js';
import {historicalPassRange} from '../../match/pass.js';
import {movementCheck} from '../../match/rules.js';
import {blockPlayers} from '../block-evaluation.js';
import {eligible,type TacticalView} from '../paths.js';

export type LocalPhase='normal'|'turnover'|'blocked'|'activation-open'|'special-phase';
export type LocalCandidate=Readonly<
 {kind:'block';actor:number;target:number;plan:BlockPlan}|
 {kind:'blitz';actor:number;target:number;plan:BlockPlan;cost:1;gfi:number|null}|
 {kind:'stand';actor:number;cost:3}|
 {kind:'foul'|'handoff'|'pass';actor:number;target:number;destination:number}|
 {kind:'end-turn';reason:'choice'|'turnover'}
>;
export function localPhase(v:TacticalView):LocalPhase{
 if(v.blocked||v.closed||v.landing||v.scorer!==null)return 'blocked';
 if(v.activation)return 'activation-open';
 if(v.bonus)return 'special-phase';
 return v.turnover?'turnover':'normal';
}
// Complete for the implemented local families only. No path search, projection,
// RNG, tactical rejection or candidate quota. Input is a fixed decision view.
export function generateLocalActions(v:TacticalView){
 const phase=localPhase(v),actions:LocalCandidate[]=[],actors:number[]=[];
 let pairs=0,unsupportedStand=0;
 if(phase==='normal'){
  const board=blockPlayers(v);
  const enemies=board.filter(p=>p.side!==v.side&&p.standing&&p.cell!==null).sort((a,b)=>a.id-b.id);
  for(const p of [...v.players].sort((a,b)=>a.id-b.id)){
   if(!eligible(v,p)||p.cell===null)continue;
   actors.push(p.id);
   const profile=p.player.profile;
   if(p.status==='prone'){
    if(profile.ma>=3)actions.push(Object.freeze({kind:'stand',actor:p.id,cost:3}));
    else unsupportedStand++;
    continue;
   }
   if(v.ball.kind==='held'&&v.ball.player===p.id&&coords(p.cell)[0]===v.attackX)continue;
   const adjacent=neighbors(p.cell);
   for(const target of enemies){
    if(!adjacent.includes(target.cell!))continue;
    pairs++;
    const plan=blockPlan(board,p.id,target.id);
    Object.freeze(plan.offensive);Object.freeze(plan.defensive);Object.freeze(plan);
    actions.push(Object.freeze({kind:'block',actor:p.id,target:target.id,plan}));
    if(!v.used.includes('blitz')){
     const gfi=movementCheck(profile.ag,0,0,0,profile.ma,profile.skills.includes(SKILLS.Sprint),v.weather).gfi;
     actions.push(Object.freeze({kind:'blitz',actor:p.id,target:target.id,plan,cost:1,gfi}));
    }
   }
   for(const q of [...v.players].sort((a,b)=>a.id-b.id)){
    if(q.id===p.id||q.cell===null)continue;
    if(q.side!==p.side){
     if(!v.used.includes('foul')&&(q.status==='prone'||q.status==='stunned')&&adjacent.includes(q.cell))
      actions.push(Object.freeze({kind:'foul',actor:p.id,target:q.id,destination:q.cell}));
     continue;
    }
    if(v.ball.kind!=='held'||v.ball.player!==p.id||q.status!=='standing')continue;
    if(!v.used.includes('handoff')&&adjacent.includes(q.cell))
     actions.push(Object.freeze({kind:'handoff',actor:p.id,target:q.id,destination:q.cell}));
    const range=historicalPassRange(p.cell,q.cell);
    if(!v.used.includes('pass')&&range!==null&&!(v.weather==='blizzard'&&(range==='long'||range==='bomb')))
     actions.push(Object.freeze({kind:'pass',actor:p.id,target:q.id,destination:q.cell}));
   }
  }
  actions.push(Object.freeze({kind:'end-turn',reason:'choice'}));
 }else if(phase==='turnover')actions.push(Object.freeze({kind:'end-turn',reason:'turnover'}));
 return Object.freeze({actions:Object.freeze(actions),diagnostics:Object.freeze({phase,actors:Object.freeze(actors),pairs,unsupportedStand,coverage:phase==='normal'?'implemented-families-complete':'not-applicable',pathExpansions:0,projectedStates:0})});
}

// Rebuild from the actual view before execution; never reuse stale block dice
// or transfer destinations. A missing candidate is invalidated, not EndTurn.
export function revalidateLocalAction(v:TacticalView,candidate:LocalCandidate):LocalCandidate|null{
 return generateLocalActions(v).actions.find(a=>{
  if(a.kind!==candidate.kind)return false;
  if(a.kind==='end-turn'&&candidate.kind==='end-turn')return a.reason===candidate.reason;
  if(!('actor' in a)||!('actor' in candidate)||a.actor!==candidate.actor)return false;
  if('target' in a&&'target' in candidate)return a.target===candidate.target&&
   (!('destination' in a)||('destination' in candidate&&a.destination===candidate.destination));
  return a.kind==='stand'&&candidate.kind==='stand';
 })??null;
}
