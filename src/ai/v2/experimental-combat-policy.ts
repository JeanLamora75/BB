import type {CombatPolicy} from './combat-policy.js';
// Provisional heuristic units, not calibrated expected touchdowns.
export const RESOURCE_COSTS=Object.freeze({reroll:0.35,bribe:0.35,attrition:0.4});
export const experimentalCombatPolicy:CombatPolicy=Object.freeze<CombatPolicy>({
 retry:c=>{
  if(c.failed!==true)return 'decline';
  if(c.options.includes('skill'))return 'skill';
  if(!c.options.includes('team'))return 'decline';
  const critical=c.objectives.some(o=>o==='score'||o==='recover'||o==='attack-carrier'||o==='transfer');
  const benefit=critical?1:c.objectives.includes('protect-carrier')?0.65:RESOURCE_COSTS.attrition;
  const cost=RESOURCE_COSTS.reroll*(c.context.lastTurn?0.5:1)*(c.context.resources.rerollStock===1?1.5:1);
  return (c.successOnRetry??0)*benefit>cost?'team':'decline';
 },
 bribe:c=>c.available&&c.success*(c.carrier?1:RESOURCE_COSTS.attrition)>RESOURCE_COSTS.bribe*(c.context.lastTurn?0.5:1),
 continuation:c=>{
  const rank=(roles:readonly string[])=>roles.includes('touchdown')?4:roles.includes('recover')?3:roles.includes('progress')?2:roles.includes('escape-pressure')?1:0;
  const choices=c.paths.filter(p=>rank(p.roles)>0&&p.path.success>=0.9);
  return [...choices].sort((a,b)=>rank(b.roles)-rank(a.roles)||b.path.success-a.path.success||a.additionalCost-b.additionalCost||a.path.destination-b.path.destination)[0]?.path??null;
 },
 pushBudget:256,pathBudget:64
});
