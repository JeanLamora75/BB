/** PathsToGoToASquare.removeParcoursStartingBy, Drefsante 0.8, offsets 0–336.
 * Sequences exclude the origin; leapDestination uses the same sentinel for
 * paths without Leap. Best pointer clearing is separate from stored flags.
 */
export type PrefixPath={squares:readonly number[];leapDestination:number|null;acceptable:boolean;best:boolean};
export function invalidateNativePrefix(prefix:PrefixPath,existing:readonly PrefixPath[]){
 const sequence=[...prefix.squares];
 if(prefix.leapDestination!==null&&sequence[sequence.length-1]!==prefix.leapDestination)
  sequence.push(prefix.leapDestination);
 let clearBest=false;
 const paths=existing.map(p=>{
  const matches=p.leapDestination===prefix.leapDestination&&p.squares.length>=sequence.length&&
   sequence.every((square,i)=>p.squares[i]===square);
  if(matches&&p.best)clearBest=true;
  return {...p,acceptable:matches?false:p.acceptable};
 });
 if(clearBest)for(const p of paths)p.acceptable=false;
 return {paths,clearBest};
}
