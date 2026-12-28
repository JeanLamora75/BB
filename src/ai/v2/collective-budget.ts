import type {ComputationBudget} from './computation-budget.js';
import type {TacticalView} from '../paths.js';
import type {DestinationEntry} from './macro-actions.js';
import type {CombatMacro} from './combat-macros.js';
import {generateCollectiveOpenings} from './collective-openings.js';
import {generateCollectiveOffense} from './collective-offense.js';
import {generateCollectiveDefense} from './collective-defense.js';
import {reviseCollectivePlans} from './collective-revision.js';
import type {MacroAction} from './macro-actions.js';
import type {PlanProgress} from './collective-plan.js';

export function buildCollectiveDecision(view:TacticalView,entries:readonly DestinationEntry[],combat:readonly CombatMacro[],actions:readonly MacroAction[],active:readonly PlanProgress[],limits={plans:64,entries:64,combat:64,pairs:4096,coordinated:64},ledger?:ComputationBudget){
 for(const n of Object.values(limits))if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid collective budget');
 // Preserve distinct actors before extra destinations.
 const diverse=<T>(items:readonly T[],actor:(x:T)=>number,limit:number)=>{
  const seen=new Set<number>(),first:T[]=[],rest:T[]=[];
  for(const x of items){const id=actor(x);if(seen.has(id))rest.push(x);else{seen.add(id);first.push(x);}}
  return [...first,...rest].slice(0,limit);
 };
 const e=diverse(entries,x=>x.candidate.player,limits.entries),c=diverse(combat,x=>x.player,limits.combat);
 const retained=reviseCollectivePlans(view,active,actions,0).registry.plans.filter(p=>p.state==='active');
 const keep=retained.slice(0,limits.plans);
 const available=limits.plans-keep.length;
 const ball=view.ball,holder=ball.kind==='held'?view.players.find(p=>p.id===ball.player):undefined;
 const own=holder?.side===view.side;
 const openingLimit=own?Math.ceil(available/2):0,offenseLimit=own?available-openingLimit:0;
 const opening=openingLimit?generateCollectiveOpenings(view,e,openingLimit,ledger):{candidates:[],omitted:0};
 const offense=offenseLimit?generateCollectiveOffense(view,e,offenseLimit,ledger):{candidates:[],omitted:0};
 const defense=!own&&available?generateCollectiveDefense(view,e,c,available,limits.pairs,ledger):{candidates:[],omitted:0,examined:0,truncated:false};
 const ids=new Set(keep.map(p=>p.plan.id));
 for(const candidate of [...opening.candidates,...offense.candidates,...defense.candidates]){
  if(keep.length>=limits.plans||ids.has(candidate.plan.plan.id))continue;
  ids.add(candidate.plan.plan.id);keep.push(candidate.plan);
 }
 return Object.freeze({decision:reviseCollectivePlans(view,keep,actions,limits.coordinated),diagnostics:Object.freeze({entriesOmitted:entries.length-e.length,combatOmitted:combat.length-c.length,activeOmitted:retained.length-Math.min(retained.length,limits.plans),openingOmitted:opening.omitted,offenseOmitted:offense.omitted,defenseOmitted:defense.omitted,defensePairs: defense.examined,defenseTruncated:defense.truncated||!!ledger&&(ledger.remaining('checks')===0||ledger.remaining('candidates')===0)})});
}
