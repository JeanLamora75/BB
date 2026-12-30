import {insertNativePath,type NativePathFacts,type NativeStoredPath} from "./drefsante-path-policy.js";
/** Compare observed native orders without inventing JVM identity hashes.
 * Orders are permutations of the same insertion-indexed collection.
 */
export function compareNativeOrderOutcomes(candidate:NativePathFacts,existing:readonly NativeStoredPath[],orders:readonly (readonly number[])[]){
 if(!orders.length)throw new Error("at least one observed order required");
 const outcomes=orders.map(order=>{
  if(order.length!==existing.length||new Set(order).size!==existing.length||order.some(i=>!Number.isInteger(i)||i<0||i>=existing.length))throw new Error("invalid native order");
  const result=insertNativePath(candidate,order.map(i=>existing[i]!));
  const flags=existing.map((_,i)=>{const p=result.paths[order.indexOf(i)]!;return [p.acceptable,p.best];});
  return {accepted:result.accepted,flags,inserted:result.accepted?result.paths[existing.length]:null};
 });
 return {equivalent:outcomes.every(o=>JSON.stringify(o)===JSON.stringify(outcomes[0])),outcomes};
}
