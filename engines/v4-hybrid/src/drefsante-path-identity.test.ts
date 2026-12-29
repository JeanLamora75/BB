import {test} from "node:test";
import assert from "node:assert/strict";
import {sameNativePath,nativePathIdentityKey} from "./drefsante-path-identity.js";
test("native path identity ignores square ordering and duplicates",()=>{
 assert.ok(sameNativePath({squares:[4,2,7,2],leapDestination:null},{squares:[7,4,2],leapDestination:null}));
});
test("native path identity distinguishes square sets",()=>{
 assert.equal(sameNativePath({squares:[2,4],leapDestination:null},{squares:[2,5],leapDestination:null}),false);
});
test("native path identity distinguishes Leap destinations and absence",()=>{
 const a={squares:[2,4,7],leapDestination:4};
 assert.notEqual(nativePathIdentityKey(a),nativePathIdentityKey({...a,leapDestination:7}));
 assert.notEqual(nativePathIdentityKey(a),nativePathIdentityKey({...a,leapDestination:null}));
 assert.ok(sameNativePath(a,{squares:[7,4,2],leapDestination:4}));
});
