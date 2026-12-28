import {coords} from '../../index.js';
import {SearchBudget,type TacticalView} from '../paths.js';
import {TacticalSnapshotSession} from './tactical-snapshot.js';
import {buildDestinationPool} from './destination-pool.js';
import {buildMacroPool} from './macro-pool.js';
import {macroContext,type MacroAction} from './macro-actions.js';
import type {ComputationBudget} from './computation-budget.js';
export function tacticalFallback(view:TacticalView,scope:ComputationBudget,bribes?:readonly [number,number]){
 if(macroContext(view)!=='normal'||!scope.take('states'))return null;
 const ball=view.ball,holder=ball.kind==='held'?view.players.find(p=>p.id===ball.player):undefined;
 const anchor=holder?.cell??(ball.kind==='loose'?ball.cell:null);
 const budget=new SearchBudget(scope.remaining('paths'));
 const snapshot=(()=>{try{return new TacticalSnapshotSession(view,budget,scope).snapshot(anchor);}finally{if(!scope.take('paths',budget.used))throw new Error('Fallback path allowance exceeded');}})();
 const limit=Math.min(32,Math.floor(scope.remaining('candidates')/2));
 if(!limit)return null;
 // Count retained destinations and macros, not upstream scans.
 const destinationScope=scope?.child({candidates:Math.floor(scope.remaining('candidates')/3),checks:Math.floor(scope.remaining('checks')/3)});
  const destinations=(()=>{try{return buildDestinationPool(view,snapshot,limit,destinationScope);}finally{destinationScope?.close();}})();
 const pool=buildMacroPool(view,destinations,limit,bribes,limit,scope);
 const active=pool.actions.filter(a=>a.kind!=='end-turn');

 const distance=(a:number,b:number)=>{const [x,y]=coords(a),[u,v]=coords(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};
 const ranked=active.flatMap(a=>{
  const entry=a.destination,actor=view.players.find(p=>p.id===a.player);
  if(!actor||actor.cell===null)return [];
  const p=a.path.success;
  let value=0;
  if(a.kind==='move'&&a.outcomes.includes('touchdown'))value=100*p;
  else if(a.kind==='move'&&a.outcomes.includes('recover'))value=80*p;
  else if(a.kind==='move'&&a.path.hasBall&&entry&&entry.candidate.progress>0)value=30*p+entry.candidate.progress;
  else if(a.kind==='move'&&p>=0.9){
   if(entry?.support?.roles.some(r=>r==='protect-carrier'||r==='clear-carrier-lane'))value=12*p;
   if(entry?.defense?.roles.some(r=>r==='pressure-carrier'||r==='mark-receiver'||r==='screen'))value=Math.max(value,10*p);
   if(ball.kind==='loose'&&anchor!==null&&distance(a.path.destination,anchor)<distance(actor.cell,anchor))value=Math.max(value,9*p);
   if(a.outcomes.includes('stand'))value=Math.max(value,5*p);
  }
  return value>0?[{action:a as MacroAction,value}]:[];
 });
 ranked.sort((a,b)=>b.value-a.value);
 return ranked[0]?.action??null;
}
