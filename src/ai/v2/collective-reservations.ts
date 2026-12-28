import {CELLS,coords} from '../../index.js';
import type {TacticalView} from '../paths.js';
import {macroContext,validMacroPath,type MacroAction,type CollectiveResource} from './macro-actions.js';
import {terminalValid} from './macro-executor.js';
import {refreshCollectivePlan,type PlanProgress} from './collective-plan.js';

export type ReservationKey=Readonly<{kind:'actor';player:number}|{kind:'cell'|'corridor';cell:number}|{kind:'resource';resource:CollectiveResource}>;
export type Reservation=Readonly<{plan:string;task:string;actor:number;key:ReservationKey}>;
export type CorridorRequest=Readonly<{plan:string;task:string;cells:readonly number[]}>;
export type ReservationConflict=Readonly<{requested:Reservation;existing:Reservation}>;
const key=(k:ReservationKey)=>k.kind==='actor'?'actor:'+k.player:k.kind==='resource'?'resource:'+k.resource:'space:'+k.cell;
const sameOwner=(a:Reservation,b:Reservation)=>a.plan===b.plan&&a.task===b.task;

// Rebuild from current plans, never retain a stale reservation across decisions.
export function buildCollectiveReservations(view:TacticalView,plans:readonly PlanProgress[],corridors:readonly CorridorRequest[]=[]){
 const refreshed=plans.map(p=>refreshCollectivePlan(p,view));
 const reservations:Reservation[]=[],conflicts:ReservationConflict[]=[];
 const index=new Map<string,Reservation[]>();
 const ids=new Set<string>();
 for(const p of refreshed){
  if(ids.has(p.plan.id))throw new Error('Duplicate collective plan id');ids.add(p.plan.id);
 }
 if(macroContext(view)!=='normal')return Object.freeze({plans:Object.freeze(refreshed),reservations:Object.freeze(reservations),conflicts:Object.freeze(conflicts)});
 for(const p of refreshed){
  if(p.state!=='active')continue;
  for(const t of p.plan.tasks){
   const state=p.tasks.find(s=>s.id===t.id)?.state;
   if(state!=='ready'&&state!=='pending')continue;
   const keys:ReservationKey[]=[{kind:'actor',player:t.actor}];
   if(t.destination!==null)keys.push({kind:'cell',cell:t.destination});
   if(t.resource!==null)keys.push({kind:'resource',resource:t.resource});
   // Corridors must be supplied anew from the current decision, not old paths.
   for(const c of corridors.filter(c=>c.plan===p.plan.id&&c.task===t.id))for(const cell of c.cells){
    if(!Number.isInteger(cell)||cell<0||cell>=CELLS)throw new RangeError('Invalid corridor cell');
    keys.push({kind:'corridor',cell});
   }
   for(const k of keys){
    const r=Object.freeze({plan:p.plan.id,task:t.id,actor:t.actor,key:Object.freeze(k)});
    const prior=index.get(key(k))??[];
    if(prior.some(q=>sameOwner(q,r)))continue;
    for(const q of prior)conflicts.push(Object.freeze({requested:r,existing:q}));
    prior.push(r);index.set(key(k),prior);reservations.push(r);
   }
  }
 }
 return Object.freeze({plans:Object.freeze(refreshed),reservations:Object.freeze(reservations),conflicts:Object.freeze(conflicts)});
}
export type ReservationDecision=Readonly<{status:'clear'|'conflict'|'preempt'|'invalid';conflicts:readonly Reservation[];affectedPlans:readonly string[];reason:string}>;
export function assessReservationConflict(view:TacticalView,action:MacroAction,reservations:readonly Reservation[],owner?:Readonly<{plan:string;task:string}>,override?:'sporting-priority'):ReservationDecision{
 const result=(status:ReservationDecision['status'],conflicts:Reservation[],reason:string)=>Object.freeze({status,conflicts:Object.freeze(conflicts),affectedPlans:Object.freeze([...new Set(conflicts.map(r=>r.plan))]),reason});
 const context=macroContext(view);
 if(action.kind==='end-turn')return context==='normal'||context==='turnover'?result('clear',[],'end-turn-alternative'):result('invalid',[],'phase');
 if(context!=='normal'||action.player!==action.path.player||!validMacroPath(view,action.path,action.kind!=='move')||(action.kind!=='move'&&((action.kind!=='block'&&view.used.includes(action.kind))||!terminalValid(view,action,true))))return result('invalid',[],'macro-preconditions');
 const spaces=new Set([action.path.destination,...action.path.steps.flatMap(s=>s.kind==='stand'?[]:[s.to])]);
 const conflicts=reservations.filter(r=>{
  if(owner&&r.plan===owner.plan&&r.task===owner.task&&r.actor===action.player)return false;
  const k=r.key;
  return k.kind==='actor'?k.player===action.player:k.kind==='resource'?k.resource===action.resource:spaces.has(k.cell);
 });
 if(!conflicts.length)return result('clear',[],'no-conflict');
 const touchdown=action.kind==='move'&&action.path.hasBall&&coords(action.path.destination)[0]===view.attackX;
 if(touchdown||override==='sporting-priority')return result('preempt',conflicts,touchdown?'conditional-touchdown':'explicit-sporting-priority');
 return result('conflict',conflicts,'review-required');
}
