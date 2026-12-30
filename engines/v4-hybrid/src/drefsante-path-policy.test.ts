import {test} from "node:test";
import {strict as assert} from "node:assert";
import {insertNativePath,insertNativePathWithSelection,compareNativeBest,potentiallyBestPath,type NativeStoredPath,type NativePathFacts} from "./drefsante-path-policy.js";
const stored=(sizeWithLeap:number,probability:number,containsLeap=false):NativeStoredPath=>({sizeWithLeap,probability,containsLeap,acceptable:true,best:true});
const candidate=(sizeWithLeap:number,probability:number,containsLeap=false):NativePathFacts=>({sizeWithLeap,probability,containsLeap});
test("path predicate replaces weaker equal or longer ordinary path",()=>{
 for(const size of [3,4]){
  const old=stored(4,.6);
  const r=potentiallyBestPath(candidate(size,.8),[old]);
  assert.equal(r.accepted,true);
  assert.deepEqual(r.paths,[{...old,acceptable:false,best:false}]);
  assert.equal(old.acceptable,true);
 }
});
test("path predicate keeps leap-free alternative when better candidate uses leap",()=>{
 const old=stored(4,.6);
 const r=potentiallyBestPath(candidate(4,.8,true),[old]);
 assert.equal(r.accepted,true);
 assert.deepEqual(r.paths,[{...old,best:false}]);
});
test("path predicate applies strict leap tolerance to weaker leap-free candidate",()=>{
 const old=stored(4,.8,true);
 for(const [prob,removed] of [[.79995,true],[.7998,false]] as const){
  const r=potentiallyBestPath(candidate(4,prob),[old]);
  assert.equal(r.accepted,true);
  assert.equal(r.paths[0]!.acceptable,!removed);
  assert.equal(r.paths[0]!.best,!removed);
 }
});
test("path predicate rejects equal-size weaker ordinary and longer candidates",()=>{
 for(const c of [candidate(4,.6),candidate(4,.5),candidate(5,.9),candidate(5,.9,true)]){
  assert.equal(potentiallyBestPath(c,[stored(4,.6)]).accepted,false);
 }
 assert.equal(potentiallyBestPath(candidate(3,.5),[stored(4,.6)]).accepted,true);
 assert.equal(potentiallyBestPath(candidate(5,.9),[stored(4,.6,true)]).accepted,true);
 assert.equal(potentiallyBestPath(candidate(5,.9,true),[stored(4,.6,true)]).accepted,false);
});
test("path predicate skips unacceptable entries and preserves prior flag updates on rejection",()=>{
 const first=stored(5,.4),second=stored(3,.9);
 const r=potentiallyBestPath(candidate(4,.8),[first,second]);
 assert.equal(r.accepted,false);
 assert.deepEqual(r.paths,[{...first,acceptable:false,best:false},second]);
 assert.equal(potentiallyBestPath(candidate(5,.1),[{...second,acceptable:false}]).accepted,true);
 assert.equal(potentiallyBestPath(candidate(5,.1),[]).accepted,true);
});

test("best comparator prefers shorter near-equal path",()=>{
 assert.deepEqual(compareNativeBest(candidate(3,.799995),candidate(4,.8)),{replace:true,discardCurrent:true});
 assert.deepEqual(compareNativeBest(candidate(3,.79998),candidate(4,.8)),{replace:false,discardCurrent:false});
});
test("best comparator preserves Leap on near-equal cost",()=>{
 assert.deepEqual(compareNativeBest(candidate(4,.799995),candidate(4,.8,true)),{replace:true,discardCurrent:true});
 assert.deepEqual(compareNativeBest(candidate(4,.79998),candidate(4,.8,true)),{replace:false,discardCurrent:false});
});
test("best replacement need not discard previous acceptable path",()=>{
 assert.deepEqual(compareNativeBest(candidate(4,.9,true),candidate(4,.8)),{replace:true,discardCurrent:false});
 assert.deepEqual(compareNativeBest(candidate(5,.9),candidate(4,.8,true)),{replace:true,discardCurrent:false});
 assert.deepEqual(compareNativeBest(candidate(4,.9),candidate(4,.8,true)),{replace:true,discardCurrent:true});
});
test("best comparator does not replace identical ordinary path",()=>{
 assert.deepEqual(compareNativeBest(candidate(4,.8),candidate(4,.8)),{replace:false,discardCurrent:false});
});

test("insertion initializes best on first path",()=>{
 const c=candidate(3,.8);
 assert.deepEqual(insertNativePath(c,[]),{accepted:true,paths:[{...c,acceptable:true,best:true}]});
});
test("insertion permits direct better longer path without universal predicate",()=>{
 const old=stored(3,.6),c=candidate(4,.9);
 assert.equal(potentiallyBestPath(c,[old]).accepted,false);
 assert.deepEqual(insertNativePath(c,[old]),{accepted:true,paths:[{...old,best:false},{...c,acceptable:true,best:true}]});
});
test("insertion invalidates replaced inferior equal-cost path",()=>{
 const old=stored(4,.6),c=candidate(4,.9);
 assert.deepEqual(insertNativePath(c,[old]),{accepted:true,paths:[{...old,acceptable:false,best:false},{...c,acceptable:true,best:true}]});
 assert.equal(old.best,true);
});
test("insertion retains shorter weaker alternative and rejects longer weaker path",()=>{
 const old=stored(4,.9),c=candidate(3,.5);
 assert.deepEqual(insertNativePath(c,[old]),{accepted:true,paths:[old,{...c,acceptable:true,best:false}]});
 assert.deepEqual(insertNativePath(candidate(5,.5),[old]),{accepted:false,paths:[old]});
});
test("insertion preserves Leap at near-equal cost in either discovery order",()=>{
 const leap=stored(4,.8,true),ordinary=stored(4,.799995);
 assert.deepEqual(insertNativePath(ordinary,[leap]),{accepted:true,paths:[{...leap,acceptable:false,best:false},{...ordinary,acceptable:true,best:true}]});
 assert.deepEqual(insertNativePath(leap,[ordinary]),{accepted:false,paths:[ordinary]});
});

test("near-equal longer Leap-saving path is acceptable without replacing best",()=>{
 // Utilities.evaluateNeighbour offsets 175–220 and 680.
 const old=stored(3,.8,true),c=candidate(4,.799995);
 assert.deepEqual(insertNativePath(c,[old]),{accepted:true,paths:[old,{...c,acceptable:true,best:false}]});
 assert.deepEqual(insertNativePath(candidate(4,.799995,true),[old]),{accepted:false,paths:[old]});
});

test("native remembered best is an independent copy after replacement",()=>{
 const old=stored(4,.6),better=candidate(4,.9);
 // First remembered best aliases the stored entry.
 const linked=insertNativePathWithSelection(better,[old],old,0);
 assert.equal(linked.paths[0]!.acceptable,false);
 // A later remembered copy is not the stored object's mutable flags.
 const detached=insertNativePathWithSelection(better,[old],old);
 assert.equal(detached.replace,true);
 assert.equal(detached.paths[0]!.acceptable,true);
 assert.equal(detached.paths[0]!.best,true);
});
