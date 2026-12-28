import type {ComputationBudget} from './computation-budget.js';
import type {ComputationBudget} from './computation-budget.js';
import {findPaths,SearchBudget,type TacticalView,type PathResult} from '../paths.js';

// Views must remain unchanged for the lifetime of this decision-local cache.
// Projected boards have distinct identities. Never retain across real actions.
export class DecisionPathCache {
 constructor(private readonly ledger?:ComputationBudget){}
 private readonly entries=new WeakMap<TacticalView,Map<string,Map<number,PathResult>>>();
 constructor(private readonly ledger?:ComputationBudget){}
 private missCount=0;
 private hitCount=0;
 private savedCount=0;
 get misses(){return this.missCount;}
 get hits(){return this.hitCount;}
 get savedExpansions(){return this.savedCount;}
 search(view:TacticalView,id:number,budget:SearchBudget,conservative=false,orientation:'objective'|'local'='objective'):PathResult{
  const limit=budget.remaining;
  let board=this.entries.get(view);
  if(!board){board=new Map();this.entries.set(view,board);}
  const key=JSON.stringify([id,conservative,orientation]);
  let results=board.get(key);
  if(!results){results=new Map();board.set(key,results);}
  const cached=results.get(limit)??[...results.values()].find(r=>!r.exhausted&&r.expanded<=limit);
  if(cached){
   this.hitCount++;
   this.savedCount+=cached.expanded;
   return {...cached,expanded:0};
  }
  this.missCount++;
  const result=findPaths(view,id,budget,conservative,orientation);
  if(!this.ledger||this.ledger.take('cacheEntries'))if(!this.ledger||this.ledger.take('cacheEntries'))results.set(limit,result);
  return result;
 }
}
