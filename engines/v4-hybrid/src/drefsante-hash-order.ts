import {javaHashSpread} from "./drefsante-path-hash.js";
/** Insertion-only OpenJDK HashSet, default capacity and load factor.
 * Tree bins deliberately rejected until their native ordering is qualified.
 * Input must contain unique entries in insertion order.
 */
export class NativeTreeBinNotQualified extends Error {
 constructor(readonly capacity:number,readonly bucketIndex:number,readonly bucketSize:number){
  super(`native HashSet tree bin not qualified: capacity=${capacity}, bucket=${bucketIndex}, size=${bucketSize}`);
  this.name="NativeTreeBinNotQualified";
 }
}
export function nativeHashSetOrder<T>(entries:readonly T[],hash:(entry:T)=>number):T[]{
 let capacity=16;
 let buckets:T[][]=Array.from({length:capacity},()=>[]);
 const resize=()=>{
  const old=buckets;capacity*=2;
  buckets=Array.from({length:capacity},()=>[]);
  for(const bucket of old)for(const entry of bucket)
   buckets[javaHashSpread(hash(entry))&(capacity-1)]!.push(entry);
 };
 let size=0;
 for(const entry of entries){
  const bucket=buckets[javaHashSpread(hash(entry))&(capacity-1)]!;
  bucket.push(entry);size++;
  if(bucket.length>=9){
   if(capacity<64)resize();
   else throw new NativeTreeBinNotQualified(capacity,javaHashSpread(hash(entry))&(capacity-1),bucket.length);
  }
  if(size>capacity*0.75)resize();
 }
 return buckets.flat();
}
