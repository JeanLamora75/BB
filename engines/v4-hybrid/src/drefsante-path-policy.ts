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
