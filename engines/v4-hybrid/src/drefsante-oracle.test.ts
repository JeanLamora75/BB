import {test} from "node:test";
import {strict as assert} from "node:assert";
import {potentiallyBestPath} from "./drefsante-path-policy.js";
// Executed against original Drefsante 0.8 JAR, PathsToGoToASquare.
// Existing size 3, probability .8, no Leap; candidate size 2, probability .9.
for(const [containsLeap,acceptable] of [[false,false],[true,true]] as const){
 test("Drefsante Java oracle: improved shorter path, Leap="+containsLeap,()=>{
  const result=potentiallyBestPath({sizeWithLeap:2,probability:.9,containsLeap},
   [{sizeWithLeap:3,probability:.8,containsLeap:false,acceptable:true,best:true}]);
  assert.equal(result.accepted,true);
  assert.equal(result.paths[0]!.acceptable,acceptable);
  assert.equal(result.paths[0]!.best,false);
 });
}

// Java oracle: existing size 3, probability .8, Leap=true.
// Columns: candidate size, probability, Leap, accepted, old acceptable, old best.
const oracleCases = [[2,0.79995,false,true,false,false],[2,0.79995,true,true,true,true],[2,0.7998,false,true,true,true],[2,0.7998,true,true,true,true],[2,0.8,false,true,false,false],[2,0.8,true,true,true,true],[2,0.9,false,true,false,false],[2,0.9,true,true,false,false],[3,0.79995,false,true,false,false],[3,0.79995,true,false,true,true],[3,0.7998,false,true,true,true],[3,0.7998,true,false,true,true],[3,0.8,false,true,false,false],[3,0.8,true,false,true,true],[3,0.9,false,true,false,false],[3,0.9,true,true,false,false],[4,0.79995,false,true,true,true],[4,0.79995,true,false,true,true],[4,0.7998,false,true,true,true],[4,0.7998,true,false,true,true],[4,0.8,false,true,true,true],[4,0.8,true,false,true,true],[4,0.9,false,true,true,true],[4,0.9,true,false,true,true]] as const;
for(const [sizeWithLeap,probability,containsLeap,accepted,acceptable,best] of oracleCases){
 test(`Drefsante Java oracle: ${sizeWithLeap}/${probability}/${containsLeap}`,()=>{
  const result=potentiallyBestPath({sizeWithLeap,probability,containsLeap},[{sizeWithLeap:3,probability:.8,containsLeap:true,acceptable:true,best:true}]);
  assert.equal(result.accepted,accepted);
  assert.equal(result.paths[0]!.acceptable,acceptable);
  assert.equal(result.paths[0]!.best,best);
 });
}

import {nativeIsBetterThan} from "./drefsante-better-path.js";
const betterOracle=[[2,.798,false],[2,.7995,true],[2,.8,true],[2,.80001,true],[3,.798,false],[3,.7995,false],[3,.8,false],[3,.80001,true],[4,.798,false],[4,.7995,false],[4,.8,false],[4,.80001,true]] as const;
for(const [sizeWithLeap,probability,expected] of betterOracle){
 test(`Drefsante Parcours.isBetterThan oracle: ${sizeWithLeap}/${probability}`,()=>{
  assert.equal(nativeIsBetterThan({sizeWithLeap,probability,containsLeap:false},{sizeWithLeap:3,probability:.8,containsLeap:true}),expected);
 });
}
