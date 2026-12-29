/** Parcours.equals: set equality, then Leap destination equality.
 * The caller supplies the native-equivalent square set, not an ordered edge list.
 */
export type NativePathIdentity=Readonly<{squares:readonly number[];leapDestination:number|null}>;
export function nativePathIdentityKey(path:NativePathIdentity):string{
 return JSON.stringify([[...new Set(path.squares)].sort((a,b)=>a-b),path.leapDestination]);
}
export function sameNativePath(a:NativePathIdentity,b:NativePathIdentity):boolean{
 return nativePathIdentityKey(a)===nativePathIdentityKey(b);
}
