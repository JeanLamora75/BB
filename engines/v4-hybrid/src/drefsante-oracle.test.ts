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
