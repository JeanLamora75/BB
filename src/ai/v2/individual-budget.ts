import {COMPUTATION_KINDS,type ComputationBudget,type ComputationCounts} from './computation-budget.js';
import {individualEntitlement} from './activation-budget.js';

// All wallets are real children of the same turn ledger, not extra credits.
export class IndividualBudgetPool {
 private readonly wallets=new Map<number,ComputationBudget>();
 constructor(private readonly ledger:ComputationBudget,actors:readonly number[],initial:ComputationCounts,percent=60){
  if(new Set(actors).size!==actors.length)throw new Error('Duplicate budget actor');
  const entitlement=individualEntitlement(initial,Math.max(1,actors.length),percent);
  for(const id of actors)this.wallets.set(id,ledger.child(entitlement));
 }
 individual(id:number,request:Partial<ComputationCounts>){
  const wallet=this.wallets.get(id);
  if(!wallet)throw new Error('Unknown budget actor');
  return wallet.child(request);
 }
 collective(request:Partial<ComputationCounts>){return this.ledger.child(request);}
 retire(id:number){const wallet=this.wallets.get(id);if(wallet){wallet.close();this.wallets.delete(id);}}
 retain(ids:readonly number[]){const active=new Set(ids);for(const id of this.wallets.keys())if(!active.has(id))this.retire(id);}
 snapshot(){return Object.freeze({individual:Object.freeze([...this.wallets].map(([id,wallet])=>Object.freeze({id,...wallet.snapshot()}))),collective:Object.freeze(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,this.ledger.remaining(k)])))});}
 close(){for(const id of this.wallets.keys())this.retire(id);}
}
