import {test} from "node:test";
import {strict as assert} from "node:assert";
import {selectNativeApproach,type NativeApproachCandidate} from "./drefsante-approach-policy.js";
const a:NativeApproachCandidate={path:{sizeWithLeap:3,probability:.8,containsLeap:false},acceptable:true,caseId:10,opposingZones:1};
test("approach prefers improved probability before case metadata",()=>{
 const b={...a,path:{...a.path,probability:.9},caseId:20,opposingZones:3};
 assert.equal(selectNativeApproach([a,b]),b);
 assert.equal(selectNativeApproach([b,a]),b);
});
test("approach tie break is asymmetric rather than a total ordering",()=>{
 const b={...a,caseId:5,opposingZones:2};
 assert.equal(selectNativeApproach([a,b]),b);
 assert.equal(selectNativeApproach([b,a]),a);
});
test("approach skips subsequent unacceptable candidates",()=>{
 const b={...a,acceptable:false,path:{...a.path,probability:1}};
 assert.equal(selectNativeApproach([a,b]),a);
 assert.equal(selectNativeApproach([b]),undefined);
 assert.equal(selectNativeApproach([]),undefined);
});
test("approach prefers shorter equal-probability path",()=>{
 const b={...a,path:{...a.path,sizeWithLeap:2},caseId:20,opposingZones:3};
 assert.equal(selectNativeApproach([a,b]),b);
});
