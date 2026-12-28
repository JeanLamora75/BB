import type {ComputationBudget} from './computation-budget.js';
import type {TacticalView} from '../paths.js';
import {generateMovementMacros,type MacroAction} from './macro-actions.js';
import {generateCombatMacros,type CombatMacro} from './combat-macros.js';
import {generateTransferMacros,type TransferMacro} from './transfer-macros.js';
import {generateFoulMacros,type FoulMacro} from './foul-macros.js';
import type {buildDestinationPool} from './destination-pool.js';

export type PooledMacro=MacroAction|CombatMacro|TransferMacro|FoulMacro;
type ActiveMacro=Exclude<PooledMacro,{kind:'end-turn'}>;
const key=(a:PooledMacro)=>a.kind==='end-turn'?'end-turn':JSON.stringify([a.kind,a.player,'target' in a?a.target:null,a.path.destination,a.path.steps,a.path.spent,a.path.hasBall,a.path.success]);
const family=(a:ActiveMacro)=>a.kind==='move'?(a.outcomes.includes('touchdown')?'touchdown':a.outcomes.includes('recover')?'recover':a.outcomes.includes('stand')?'stand':a.destination?.candidate.progress===undefined?'move':a.destination.candidate.progress>0?'advance':a.destination.candidate.progress<0?'retreat':'lateral'):a.kind;
export function diversifyMacros(input:readonly PooledMacro[],limit=256){
 if(!Number.isSafeInteger(limit)||limit<0)throw new Error('Invalid macro limit');
 const unique=[...new Map(input.map(a=>[key(a),a])).values()];
 const active=unique.filter((a):a is ActiveMacro=>a.kind!=='end-turn');
 const end=unique.find(a=>a.kind==='end-turn');
 const selected:PooledMacro[]=[],used=new Set<PooledMacro>(),actors=new Set<number>(),families=new Set<string>(),targets=new Set<string>();
 const targetKey=(a:ActiveMacro)=>'target' in a?JSON.stringify([a.kind,a.target]):JSON.stringify([a.kind,a.path.destination]);
 const add=(a:ActiveMacro)=>{selected.push(a);used.add(a);actors.add(a.player);families.add(family(a));targets.add(targetKey(a));};
 // End turn is outside the active-action allowance, even at zero.
 // Preserve scoring alternatives first, one per actor.
 const keys=new Map(active.map(a=>[a,key(a)]));
 const ordered=[...active].sort((a,b)=>b.movementSuccess-a.movementSuccess||a.movementCost+a.terminalCost-b.movementCost-b.terminalCost||a.player-b.player||keys.get(a)!.localeCompare(keys.get(b)!));
 for(const a of ordered)if(selected.length<limit&&family(a)==='touchdown'&&!actors.has(a.player))add(a);
 // Preserve recovery before general coverage when capacity permits.
 const recovery=ordered.find(a=>!used.has(a)&&family(a)==='recover');
 if(recovery&&selected.length<limit)add(recovery);
 // Cover new families, then actors, then targets before repeats.
 while(selected.length<limit){
  const remaining=ordered.filter(a=>!used.has(a));
  const next=remaining.find(a=>!families.has(family(a)))??remaining.find(a=>!actors.has(a.player))??remaining.find(a=>!targets.has(targetKey(a)))??remaining[0];
  if(!next)break;
  add(next);
 }
 const count=(items:readonly PooledMacro[])=>{const out:Record<string,number>={};for(const a of items){const k=a.kind;out[k]=(out[k]??0)+1;}return Object.freeze(out);};
 const omitted=active.length-selected.length;
 if(end)selected.push(end);
 return Object.freeze({actions:Object.freeze(selected),diagnostics:Object.freeze({limit,generated:input.length,unique:unique.length,duplicates:input.length-unique.length,omitted,selectionTruncated:omitted>0,actorsAvailable:new Set(active.map(a=>a.player)).size,actorsSelected:actors.size,familiesAvailable:new Set(active.map(family)).size,familiesSelected:families.size,targetsAvailable:new Set(active.map(targetKey)).size,targetsSelected:targets.size,availableByKind:count(unique),selectedByKind:count(selected)})});
}
export function buildMacroPool(view:TacticalView,pool:ReturnType<typeof buildDestinationPool>,limit=256,bribes?:readonly [number,number],generationLimit=limit,ledger?:ComputationBudget){
 const movement=generateMovementMacros(view,pool,ledger),combat=generateCombatMacros(view,pool,generationLimit,ledger),transfer=generateTransferMacros(view,pool,generationLimit,ledger),foul=generateFoulMacros(view,pool,bribes,generationLimit,ledger);
 const selected=diversifyMacros([...movement.actions,...combat.actions,...transfer.actions,...foul.actions],limit);
 return Object.freeze({actions:selected.actions,diagnostics:Object.freeze({...selected.diagnostics,generationLimit,generationOmitted:combat.diagnostics.generationOmitted+transfer.diagnostics.generationOmitted+foul.diagnostics.generationOmitted,generationTruncated:movement.diagnostics.generationTruncated||combat.diagnostics.generationTruncated||transfer.diagnostics.generationTruncated||foul.diagnostics.generationTruncated,context:movement.diagnostics.context,searchTruncated:pool.diagnostics.searchTruncated,destinationSelectionTruncated:pool.diagnostics.selectionTruncated,unknownCells:pool.diagnostics.unknownCells,resources:foul.diagnostics.resources,passChartQualified:transfer.diagnostics.passChartQualified,rejected:movement.diagnostics.rejected+combat.diagnostics.rejected+transfer.diagnostics.rejected+foul.diagnostics.rejected})});
}
