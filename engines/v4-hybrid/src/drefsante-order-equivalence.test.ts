import {test} from "node:test";
import {strict as assert} from "node:assert";
import {compareNativeOrderOutcomes} from "./drefsante-order-equivalence.js";
import type {NativeStoredPath} from "./drefsante-path-policy.js";
const best:NativeStoredPath={sizeWithLeap:4,probability:0.9,containsLeap:false,acceptable:true,best:true};
const weak:NativeStoredPath={sizeWithLeap:3,probability:0.5,containsLeap:false,acceptable:true,best:false};
const blocker:NativeStoredPath={sizeWithLeap:2,probability:0.8,containsLeap:false,acceptable:true,best:false};
test("native early rejection can leave order-dependent flags",()=>{
 const candidate={sizeWithLeap:3,probability:0.7,containsLeap:false};
 const result=compareNativeOrderOutcomes(candidate,[best,weak,blocker],[[0,1,2],[0,2,1]]);
 assert.equal(result.equivalent,false);
 assert.equal(result.outcomes[0]!.accepted,false);
 assert.equal(result.outcomes[1]!.accepted,false);
 assert.equal(result.outcomes[0]!.flags[1]![0],false);
 assert.equal(result.outcomes[1]!.flags[1]![0],true);
});
test("native strict improvement is independent of ordinary order",()=>{
 const result=compareNativeOrderOutcomes({sizeWithLeap:1,probability:1,containsLeap:false},[best,weak],[[0,1],[1,0]]);
 assert.equal(result.equivalent,true);
});
test("order comparison rejects incomplete or duplicate permutations",()=>{
 const candidate={sizeWithLeap:1,probability:1,containsLeap:false};
 assert.throws(()=>compareNativeOrderOutcomes(candidate,[best,weak],[[0,0]]),/invalid native order/);
 assert.throws(()=>compareNativeOrderOutcomes(candidate,[best,weak],[]),/observed order/);
});
