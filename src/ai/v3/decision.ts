import {type TacticalView} from '../paths.js';
import {generateActivations,type Activation} from './activations.js';
import {analyzeReferenceContext} from './context.js';
import {assignReferenceMissions,type Mission} from './missions.js';
import {blockPreparations,referenceRisk,type SupportPreparation} from './preparation.js';
import {type MoveStep} from '../paths.js';

const sameSteps=(a:readonly MoveStep[],b:readonly MoveStep[])=>a.length===b.length&&a.every((s,i)=>{
 const t=b[i];return t!==undefined&&s.kind===t.kind&&(s.kind==='stand'||('to' in t&&s.to===t.to));
});
export type AnnotatedActivation=Readonly<{action:Activation;mission:Mission|null;fulfillsMission:boolean;preparations:readonly SupportPreparation[]}>;
export function buildReferenceDecision(v:TacticalView){
 const portfolio=generateActivations(v),context=analyzeReferenceContext(v),risk=referenceRisk(v);
 const normal=portfolio.phase==='normal';
 const missions=normal?assignReferenceMissions(v,portfolio.maps):[];
 const preparations=normal?blockPreparations(v,portfolio.maps):[];
 const actions:AnnotatedActivation[]=portfolio.actions.map(action=>{
  if(action.kind==='end-turn')return {action,mission:null,fulfillsMission:false,preparations:[]};
  const mission=missions.find(m=>m.actor===action.actor)??null;
  const fulfillsMission=mission!==null&&action.destination===mission.destination&&
   (mission.role!=='pickup'&&mission.role!=='carrier'||action.kind==='move'&&action.hasBall);
  const related=action.kind==='move'?preparations.filter(p=>p.path.player===action.actor&&p.path.destination===action.destination&&sameSteps(p.path.steps,action.steps)):[];
  return {action,mission,fulfillsMission,preparations:related};
 });
 const eligible=normal?context.eligible:[];
 const missingMaps=eligible.filter(id=>!portfolio.maps.has(id));
 const withoutActivation=eligible.filter(id=>!actions.some(a=>'actor' in a.action&&a.action.actor===id));
 return {phase:portfolio.phase,context,risk,missions,actions,diagnostics:{
  eligible,missingMaps,withoutActivation,generated:actions.length,
  coverage:normal?(missingMaps.length?'incomplete':'implemented-families-complete'):'not-applicable',
  reachExpansions:[...portfolio.maps.values()].reduce((sum,m)=>sum+m.expanded,0),
  supportPreparations:preparations.length
 }};
}
