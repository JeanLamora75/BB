import fs from 'node:fs';
import assert from 'node:assert/strict';
import {receiverFixture} from './d06-fixture.mjs';
import {estimateReceiverPass,chooseReceiverPass,estimateDirectReceiverCatch} from '/tmp/r5-receiver/receiver-pass.js';
import {DrefsanteDecisionExclusions} from '/tmp/r5-receiver/drefsante-action-availability.js';
let pass=0,passMatch=0,catchTotal=0,catchMatch=0,edge=0,edgeMatch=0,edgeCatch=0,edgeCatchMatch=0;
let observations=0;
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(!line.startsWith('D06_CATCH|'))continue;
 const [,sideText,layoutText,method,target,result]=line.split('|');
 if(target!=='r'||!['getBestProbabilityToPass','getProbabilityToCatchBall'].includes(method))continue;
 const side=Number(sideText),layout=Number(layoutText),{t,r,options}=receiverFixture(side,layout);
 if(layout>=89)continue;
 const estimate=estimateReceiverPass(t,'r',options);
 const direct=method==='getProbabilityToCatchBall';
 const native=Number(result.match(/(?:^|[:,])getProbability=([^,]+)/)?.[1]);
 assert.ok(Number.isFinite(native),'missing native probability');
 const v4=direct?estimateDirectReceiverCatch(t,'r',options):estimate?.probability??0;
 const same=Math.abs(v4-native)<1e-8,edgeCase=r.position.x===0||r.position.x===25||r.position.y===0||r.position.y===14;
 if(direct){if(edgeCase){edgeCatch++;if(same)edgeCatchMatch++;}else{catchTotal++;if(same)catchMatch++;}}
 else{if(edgeCase){edge++;if(same)edgeMatch++;}else{pass++;if(same)passMatch++;}}
 observations++;
 if([27,28,29].includes(layout))assert.equal(chooseReceiverPass(t,'r',options),undefined);
 if(layout===1&&!direct){
  assert.ok(chooseReceiverPass(t,'r',options));
  const exclusions=new DrefsanteDecisionExclusions();exclusions.addException(r,'test');
  assert.equal(chooseReceiverPass(t,'r',{...options,exclusions}),undefined);
  exclusions.addExceptionButNotForReceive(r,'test');assert.ok(chooseReceiverPass(t,'r',{...options,exclusions}));
  assert.equal(chooseReceiverPass({...t,resources:{...t.resources,pass:false}},'r',options),undefined);
 }
 console.log('D06_PASS '+JSON.stringify({side,layout,method,native,v4,same,edgeCase,estimate}));
}
console.log('D06 pass matrix '+JSON.stringify({observations,pass,passMatch,catchTotal,catchMatch,edge,edgeMatch,edgeCatch,edgeCatchMatch}));
assert.equal(observations,184,'pass and catch matrix incomplete');
assert.equal(passMatch,pass,'interior pass estimate divergence');
assert.equal(catchMatch,catchTotal,'interior direct-reception estimate divergence');
assert.equal(edgeMatch,edge,'boundary pass estimate divergence');
assert.equal(edgeCatchMatch,edgeCatch,'boundary direct-reception estimate divergence');
