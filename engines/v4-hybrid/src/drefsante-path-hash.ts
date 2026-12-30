/** Drefsante 0.8 Parcours.hashCode bytecode offsets 0–30.
 * Java Integer set hash is the sum of unique element hashes.
 */
export function nativePathHash(squares:readonly number[],leapDestination:number|null):number{
 let hash=0;
 for(const square of new Set(squares))hash=(hash+square)|0;
 return (hash+Math.imul(31,(leapDestination??-1)+1))|0;
}
/** OpenJDK HashMap hash spreading; not a complete HashSet iteration model. */
export function javaHashSpread(hash:number):number{return (hash^(hash>>>16))|0;}
