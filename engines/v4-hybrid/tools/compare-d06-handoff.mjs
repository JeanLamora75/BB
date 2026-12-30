import fs from 'node:fs';
import assert from 'node:assert/strict';
import {receiverFixture} from './d06-fixture.mjs';
import {chooseReceiverHandoff,estimateReceiverHandoff} from '/tmp/r5-receiver/receiver-handoff.js';
import {DrefsanteDecisionExclusions} from '/tmp/r5-receiver/drefsante-action-availability.js';
// Only the ordinary, unmarked legal handoff subproblem is a conformance gate.
// The marked and ineligible variants remain explicit diagnostics; the native
// tactical estimator must not replace physical eligibility or catch rules.
const cases=new Set([1,5,7,10,12,15,18,21,24,25,26,30,35]);
const diagnostic=new Set([27,28,29,31,32]);
let matched=0,total=0,estMatched=0,estTotal=0;
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(!line.startsWith('D06_CATCH|'))continue;
 const [,sideText,layoutText,method,target,result]=line.split('|');
 if(method!=='getBestProbabilityToHandoff'||target!=='r')continue;
 const side=Number(sideText),layout=Number(layoutText);
 if(layout>=69)continue;

 const {t,a,r,options}=receiverFixture(side,layout);
 const actual=chooseReceiverHandoff(t,'r',options);
 const estimate=estimateReceiverHandoff(t,'r',options);
 const native=Number(result.match(/(?:^|[:,])getProbability=([^,]+)/)?.[1]);
 assert.ok(Number.isFinite(native),'missing native probability');
 estTotal++;if(Math.abs(estimate-native)<1e-8)estMatched++;
 if(layout===1){const exclusions=new DrefsanteDecisionExclusions();exclusions.addException(r,'test');assert.equal(chooseReceiverHandoff(t,'r',{...options,exclusions}),undefined);exclusions.addExceptionButNotForReceive(r,'test');assert.ok(chooseReceiverHandoff(t,'r',{...options,exclusions}));assert.equal(chooseReceiverHandoff({...t,resources:{...t.resources,handoff:false}},'r',options),undefined);}
 const same=Math.abs((actual?.probability??0)-native)<1e-8;
 if(cases.has(layout)){total++;if(same)matched++;}
 if(actual){
  assert.equal(actual.action.playerId,'a');assert.equal(actual.action.targetId,'r');
  const q=actual.action.path.at(-1)?.destination??a.position;
  assert.equal(Math.max(Math.abs(q.x-r.position.x),Math.abs(q.y-r.position.y)),1);
 }
 if([27,28,29].includes(layout))assert.equal(actual,undefined,'ineligible receiver must never be proposed');
 console.log('D06_HANDOFF '+JSON.stringify({side,layout,native,estimate,estimateSame:Math.abs(estimate-native)<1e-8,v4:actual?.probability??0,same,scope:cases.has(layout)?'ordinary':diagnostic.has(layout)?'diagnostic':'extended',movement:actual?.movementProbability,catch:actual?.catchProbability}));
}
console.log('D06 ordinary handoff probability '+matched+'/'+total);
assert.equal(total,26,'ordinary handoff matrix incomplete');
assert.equal(matched,total,'ordinary handoff probability divergence');

console.log('D06 tactical handoff estimate '+estMatched+'/'+estTotal);
assert.equal(estTotal,52,'tactical matrix incomplete');
assert.equal(estMatched,estTotal,'tactical handoff estimate divergence');
