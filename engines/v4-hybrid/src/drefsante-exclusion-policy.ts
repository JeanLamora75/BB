/** Utilities.evaluateNeighbour bytecode offsets 697–743.
 * The excluded square is the source of the extension, not its destination.
 * The caller supplies the native reference probability and minimum distance.
 */
export function excludesNativeSource(candidate:{probability:number;sizeWithLeap:number;containsLeap:boolean},referenceProbability:number,minimumDistance:number):boolean{
 return Math.abs(candidate.probability-referenceProbability)<=0.00001
  &&candidate.sizeWithLeap===minimumDistance&&!candidate.containsLeap;
}
