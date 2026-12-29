import {COMPUTATION_KINDS,type ComputationBudget,type ComputationCounts} from './computation-budget.js';
import {individualEntitlement} from './activation-budget.js';

// All wallets are real children of the same turn ledger, not extra credits.
export class IndividualBudgetPool {
 private readonly wallets=new Map<number,ComputationBudget>();
 private readonly entitlement:ComputationCounts;
 constructor(private readonly ledger:ComputationBudget,actors:readonly number[],initial:ComputationCounts,percent=60){
  if(new Set(actors).size!==actors.length)throw new Error('Duplicate budget actor');
  this.entitlement=individualEntitlement(initial,Math.max(1,actors.length),percent);
  for(const id of actors)this.wallets.set(id,ledger.child(this.entitlement));
 }
 individual(id:number,request:Partial<ComputationCounts>){
  const wallet=this.wallets.get(id);
  if(!wallet)return this.ledger.child(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,Math.min(request[k]??0,this.entitlement[k])])));
  return wallet.child(request);
 }
 collective(request:Partial<ComputationCounts>){return this.ledger.child(request);}
 retire(id:number){const wallet=this.wallets.get(id);if(wallet){wallet.close();this.wallets.delete(id);}}
 retain(ids:readonly number[]){const active=new Set(ids);for(const id of this.wallets.keys())if(!active.has(id))this.retire(id);}
 snapshot(){return Object.freeze({individual:Object.freeze([...this.wallets].map(([id,wallet])=>Object.freeze({id,...wallet.snapshot()}))),collective:Object.freeze(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,this.ledger.remaining(k)])))});}
 close(){for(const id of this.wallets.keys())this.retire(id);}
}
