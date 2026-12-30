import {javaHashSpread} from "./drefsante-path-hash.js";
import {NativeTreeBin,type TreeEntry} from "./drefsante-tree-bin.js";
type Bucket<T>=TreeEntry<T>[]|NativeTreeBin<T>;
const chain=<T>(bucket:Bucket<T>):readonly TreeEntry<T>[]=>bucket instanceof NativeTreeBin?bucket.entries():bucket;
/** Insertion-only Java HashSet ordering, default capacity and load factor.
 * Values must be unique under the caller's equality predicate.
 * By default the identity tie-break is a stable, increasing insertion rank;
 * it is one admissible identity ordering, NOT a reconstruction of JVM IDs.
 * Supplying observed signed identity ranks allows exact oracle comparisons.
 */
export class NativeHashSet<T>{
 private capacity:number;
 private buckets:Bucket<T>[];
 private size=0;
 constructor(private readonly hash:(entry:T)=>number,private readonly identityRank?:(entry:T)=>number,expectedSize=0){
  this.capacity=16;while(expectedSize>this.capacity*0.75)this.capacity*=2;
  this.buckets=Array.from({length:this.capacity},()=>[]);
 }
 private resize(){
  const old=this.buckets,oldCapacity=this.capacity;
  this.capacity*=2;
  this.buckets=Array.from({length:this.capacity},()=>[]);
  for(let i=0;i<oldCapacity;i++){
   const bucket=old[i]!,low:TreeEntry<T>[]=[],high:TreeEntry<T>[]=[];
   for(const entry of chain(bucket))((entry.hash&oldCapacity)===0?low:high).push(entry);
   // A tree split preserves linked order on each side. Sides of <=6
   // become lists; if both sides are populated, larger sides re-treeify.
   if(bucket instanceof NativeTreeBin){
    this.buckets[i]=low.length<=6?low:high.length?new NativeTreeBin(low):bucket;
    this.buckets[i+oldCapacity]=high.length<=6?high:low.length?new NativeTreeBin(high):bucket;
   }else{
    this.buckets[i]=low;this.buckets[i+oldCapacity]=high;
   }
  }
 }
 add(value:T){
  const entry:TreeEntry<T>={value,hash:javaHashSpread(this.hash(value)),rank:(this.identityRank?this.identityRank(value):this.size)|0};
  const index=entry.hash&(this.capacity-1),bucket=this.buckets[index]!;
  if(bucket instanceof NativeTreeBin)bucket.add(entry);
  else{
   bucket.push(entry);
   if(bucket.length>=9){
    if(this.capacity<64)this.resize();
    else this.buckets[index]=new NativeTreeBin(bucket);
   }
  }
  this.size++;
  if(this.size>this.capacity*0.75)this.resize();
 }
 values():T[]{
  return this.buckets.flatMap(bucket=>chain(bucket).map(entry=>entry.value));
 }
}
export function nativeHashSetOrder<T>(entries:readonly T[],hash:(entry:T)=>number,rank?:(entry:T)=>number):T[]{
 const set=new NativeHashSet(hash,rank);
 for(const entry of entries)set.add(entry);
 return set.values();
}
