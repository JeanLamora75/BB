import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateSetup} from '../../dist/match/rules.js';
import {positionPreferences,placementStats} from '../../app/shared/tactics.mjs';
const ids=['off_balanced','off_axial','off_left','off_right','off_spread','def_wall','def_boat','def_anchor','def_chevron','def_deep'];
const parameters=['aggression','risk','width','depth','protection','passing','pressure','marking','tempo','cohesion'];
const keys=(v,expected)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===expected.length&&expected.every(k=>Object.hasOwn(v,k));
const assert=(ok)=>{if(!ok)throw Error('Référentiel tactique invalide');};
export function validateCatalog(catalog){
  assert(keys(catalog,['schemaVersion','tactics'])&&catalog.schemaVersion===1&&Array.isArray(catalog.tactics));
  assert(catalog.tactics.length===ids.length&&new Set(catalog.tactics.map(t=>t?.id)).size===ids.length);
  for(const t of catalog.tactics){
    assert(keys(t,['id','mode','strategyId','preferredFlank','slots','parameters'])&&ids.includes(t.id));
    const offensive=t.id.startsWith('off_');
    assert(t.mode===(offensive?'offensive':'defensive')&&t.strategyId===t.id);
    assert(t.preferredFlank===(t.id==='off_left'?'left':t.id==='off_right'?'right':null));
    assert(Array.isArray(t.slots)&&t.slots.length===11&&t.slots.every(s=>keys(s,['cell','profile'])&&Object.hasOwn(positionPreferences,s.profile)));
    validateSetup(0,11,t.slots.map(s=>s.cell));
    assert(keys(t.parameters,parameters)&&parameters.every(k=>!offensive&&k==='passing'?t.parameters[k]===null:Number.isInteger(t.parameters[k])&&t.parameters[k]>=0&&t.parameters[k]<=100));
  }
  const left=catalog.tactics.find(t=>t.id==='off_left'),right=catalog.tactics.find(t=>t.id==='off_right');
  assert(left.slots.every(s=>right.slots.some(r=>r.cell===26*(14-Math.floor(s.cell/26))+s.cell%26&&r.profile===s.profile)));
  assert(parameters.every(k=>left.parameters[k]===right.parameters[k]));
  return catalog;
}
const raw=readFileSync(new URL('../../data/references/tactics.json',import.meta.url),'utf8');
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
export const tacticalCatalog=freeze(validateCatalog(JSON.parse(raw)));
export const catalogVersion=createHash('sha256').update(raw).digest('hex');
export function resolveTactic(formation,mode,catalog=tacticalCatalog){
  const t=catalog.tactics.find(t=>t.id===formation.tactic_id&&t.mode===mode);
  if(!t)throw Error('Tactique invalide');
  if(!placementStats(formation.starters.map(s=>s.cell),formation.starters.length+formation.substitutes.length).valid)throw Error('Composition invalide');
  return structuredClone({tactic_id:t.id,strategyId:t.strategyId,preferredFlank:t.preferredFlank,parameters:t.parameters,starters:formation.starters,substitutes:formation.substitutes});
}
export function snapshotMatchTactics(lineup){
  return freeze({catalogVersion,offensive:resolveTactic(lineup.offensive,'offensive'),defensive:resolveTactic(lineup.defensive,'defensive')});
}
