import type {NativePathFacts} from "./drefsante-path-policy.js";
// Parcours.isBetterThan, Drefsante 0.8, bytecode offsets 0–47.
export function nativeIsBetterThan(candidate:NativePathFacts,current:NativePathFacts):boolean{
 return candidate.probability>current.probability||
  (Math.abs(candidate.probability-current.probability)<=0.001&&candidate.sizeWithLeap<current.sizeWithLeap);
}
