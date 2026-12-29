import {test} from "node:test";
import {strict as assert} from "node:assert";
import {invalidateNativePrefix,type PrefixPath} from "./drefsante-prefix-policy.js";
const path=(squares:number[],leapDestination:number|null=null,best=false):PrefixPath=>({squares,leapDestination,acceptable:true,best});
test("prefix invalidation matches complete ordered prefix and Leap destination",()=>{
 const prefix=path([1,2]);
 const paths=[path([1,2,3]),path([1,3,2]),path([1]),path([1,2,3],2)];
 const result=invalidateNativePrefix(prefix,paths);
 assert.deepEqual(result.paths.map(p=>p.acceptable),[false,true,true,true]);
 assert.equal(result.clearBest,false);
 assert.ok(paths.every(p=>p.acceptable));
});
test("prefix invalidation clears best pointer and all acceptability flags",()=>{
 const paths=[path([1,2,3],null,true),path([4,5]),path([1,2],2)];
 const result=invalidateNativePrefix(path([1,2]),paths);
 assert.equal(result.clearBest,true);
 assert.ok(result.paths.every(p=>!p.acceptable));
 assert.equal(result.paths[0]!.best,true);
 assert.ok(paths.every(p=>p.acceptable));
});
test("Leap prefix appends destination only when absent at end",()=>{
 const paths=[path([1,3,4],3),path([1,4,3],3),path([1,3,4],4)];
 for(const prefix of [path([1],3),path([1,3],3)]){
  const result=invalidateNativePrefix(prefix,paths);
  assert.deepEqual(result.paths.map(p=>p.acceptable),[false,true,true]);
  assert.equal(result.clearBest,false);
 }
});
test("prefix invalidation preserves previously unacceptable paths",()=>{
 const old={...path([4,5]),acceptable:false};
 assert.deepEqual(invalidateNativePrefix(path([1]),[old]),{paths:[old],clearBest:false});
});
