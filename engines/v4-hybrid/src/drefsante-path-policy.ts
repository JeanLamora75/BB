// Drefsante 0.8 PathsToGoToASquare.isPotentiallyBestParcoursOfThisSize,
// bytecode offsets 0–200. Preserve iteration order and early rejection,
// including flag changes made before a later rejection.
export type NativePathFacts={sizeWithLeap:number;probability:number;containsLeap:boolean};
export type NativeStoredPath=NativePathFacts&{acceptable:boolean;best:boolean};
export const DREFSANTE_LEAP_TOLERANCE=0.0001;
export function potentiallyBestPath(candidate:NativePathFacts,existing:readonly NativeStoredPath[]){
 const paths=existing.map(p=>({...p}));
 for(const p of paths){
  if(candidate.sizeWithLeap<=p.sizeWithLeap&&p.acceptable){
   if(candidate.probability>p.probability){
    if(!p.containsLeap&&candidate.containsLeap)p.best=false;
    else {p.acceptable=false;p.best=false;}
   }else if(!candidate.containsLeap&&p.containsLeap){
    if(Math.abs(candidate.probability-p.probability)<DREFSANTE_LEAP_TOLERANCE){
     p.acceptable=false;p.best=false;
    }
   }else if(candidate.sizeWithLeap===p.sizeWithLeap)return {accepted:false,paths};
  }else if(p.acceptable&&(!p.containsLeap||candidate.containsLeap)){
   return {accepted:false,paths};
  }
 }
 return {accepted:true,paths};
}

/** Utilities.evaluateNeighbour, bytecode offsets 264–517.
 * Includes near-equal guard at offsets 141–261; caller must check acceptability.
 * Not a complete insertion policy.
 */
export const DREFSANTE_BEST_TOLERANCE=0.00001;
export function compareNativeBest(candidate:NativePathFacts,current:NativePathFacts){
 const near=Math.abs(candidate.probability-current.probability)<DREFSANTE_BEST_TOLERANCE;
 if(near&&candidate.sizeWithLeap>=current.sizeWithLeap){
  // evaluateNeighbour offsets 141–261: only a Leap-saving candidate
  // can replace at equal cost, subject to the acceptability predicate.
  const replace=candidate.sizeWithLeap===current.sizeWithLeap&&current.containsLeap&&!candidate.containsLeap;
  return {replace,discardCurrent:replace};
 }
 if(near&&candidate.sizeWithLeap<current.sizeWithLeap)
  return {replace:true,discardCurrent:current.containsLeap||!candidate.containsLeap};
 if(near&&candidate.sizeWithLeap===current.sizeWithLeap&&current.containsLeap&&!candidate.containsLeap)
  return {replace:true,discardCurrent:true};
 if(candidate.probability>current.probability)
  return {replace:true,discardCurrent:(candidate.sizeWithLeap<=current.sizeWithLeap&&!candidate.containsLeap)||
   (candidate.sizeWithLeap<current.sizeWithLeap&&candidate.containsLeap===current.containsLeap)};
 return {replace:false,discardCurrent:false};
}

/** evaluateNeighbour offsets 141–680, before terminal and range guards.
 * The native acceptability predicate is conditional, not a universal gate.
 */
export function insertNativePathWithSelection(candidate:NativePathFacts,existing:readonly NativeStoredPath[],current:NativePathFacts|undefined,linkedIndex?:number){
 if(!current)return {accepted:true,replace:true,paths:[...existing.map(p=>({...p})),{...candidate,acceptable:true,best:true}]};
 const near=Math.abs(candidate.probability-current.probability)<DREFSANTE_BEST_TOLERANCE;
 const shorter=candidate.sizeWithLeap<current.sizeWithLeap;
 const savesLeap=current.containsLeap&&!candidate.containsLeap;
 const comparison=compareNativeBest(candidate,current);
 const conditional=near&&!shorter?savesLeap:!comparison.replace&&(shorter||savesLeap);
 const result=conditional?potentiallyBestPath(candidate,existing):{accepted:comparison.replace,paths:existing.map(p=>({...p}))};
 if(!result.accepted)return {...result,replace:false};
 if(comparison.replace&&linkedIndex!==undefined){
  result.paths[linkedIndex]!.best=false;
  if(comparison.discardCurrent)result.paths[linkedIndex]!.acceptable=false;
 }
 result.paths.push({...candidate,acceptable:true,best:comparison.replace});
 return {...result,replace:comparison.replace};
}
/** Single-step compatibility helper when the remembered best aliases its stored path.
 * Reach propagation instead tracks the remembered copy separately.
 */
export function insertNativePath(candidate:NativePathFacts,existing:readonly NativeStoredPath[]){
 const linked=existing.findIndex(p=>p.best);
 const {accepted,paths}=insertNativePathWithSelection(candidate,existing,existing[linked],linked<0?undefined:linked);
 return {accepted,paths};
}
