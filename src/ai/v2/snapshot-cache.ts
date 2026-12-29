import {SearchBudget,type TacticalView} from '../paths.js';
import {TacticalSnapshotSession} from './tactical-snapshot.js';
import type {ComputationBudget} from './computation-budget.js';
type Snapshot=ReturnType<TacticalSnapshotSession['snapshot']>;
export class SnapshotCache {
 private readonly entries=new Map<string,Snapshot>();
 private hits=0;private misses=0;private saved=0;private evictions=0;
 constructor(private readonly capacity=32,private readonly ledger?:ComputationBudget){
  if(!Number.isSafeInteger(capacity)||capacity<0)throw new RangeError('Invalid cache capacity');
 }
 snapshot(view:TacticalView,budget:SearchBudget,anchor:number|null,missions?:ReadonlyMap<number,readonly number[]>):Snapshot{
  // Exact serialized tactical inputs, not a regulatory-state equivalence key.
  // Allowance is part of the key even for complete results.
  const key=JSON.stringify([view,budget.remaining,anchor,missions?[...missions.entries()].sort((a,b)=>a[0]-b[0]):null]);
  const hit=this.entries.get(key);
  if(hit){this.hits++;this.saved+=hit.diagnostics.used;this.entries.delete(key);this.entries.set(key,hit);return hit;}
  this.misses++;
  const result=new TacticalSnapshotSession(view,budget,this.ledger,missions).snapshot(anchor);
  if(this.capacity>0&&!result.own.truncated&&!result.threat.truncated&&(!this.ledger||this.ledger.take('cacheEntries'))){
   if(this.entries.size>=this.capacity){this.entries.delete(this.entries.keys().next().value!);this.evictions++;}
   this.entries.set(key,result);
  }
  return result;
 }
 clear(){this.entries.clear();}
 usage(){return Object.freeze({hits:this.hits,misses:this.misses,savedExpansions:this.saved,evictions:this.evictions,entries:this.entries.size});}
}
