import type {TurnState} from "./activation.js";
import {generateHybridCandidates,type MacroCandidate} from "./lugl-actions.js";
import {projectLuglMacro,type MacroProjectionOptions} from "./lugl-macro-projection.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
export type ProjectedCombat=Readonly<{candidate:MacroCandidate;projection:ReturnType<typeof projectLuglMacro>}>;
/** R5 bridge: preserve native candidate order and full terminal distributions.
 * Do not substitute physical KO for Drefsante PutKo or reweight a projected blitz.
 */
export function projectOrdinaryCombatCandidates(t:TurnState,exclusions:DrefsanteDecisionExclusions,options:MacroProjectionOptions,epsilon=.01,maxOut=512):readonly ProjectedCombat[]{
 const candidates=generateHybridCandidates(t,{allows:(id,role)=>exclusions.allows(id,role),shortBlitzAlternatives:true},{blizzard:options.blizzard});
 return candidates.filter(c=>c.action.kind==="block"||c.action.kind==="blitz").map(candidate=>({candidate,projection:projectLuglMacro(t,candidate.action,options,epsilon,maxOut)}));
}
