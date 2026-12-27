// R05.2 — Observational diagnosis. No gameplay or AI policy mutation.
import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';

const seeds=[1,2,3];
const summaries=[];
for(const seed of seeds){
 const m=simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],seed,0,undefined,8);
 if(!m.statistics.scoreVerified||!m.aiDiagnostics.every(t=>t.ended))throw Error('Match non verifie : '+seed);
 const bySide=[0,1].map(side=>{
  const turns=m.aiDiagnostics.filter(t=>t.side===side&&!t.bonus);
  const decisions=turns.flatMap(t=>t.decisions.map((d,i)=>({turn:t.turnCounters[side],half:t.half,step:t.step,index:i,detail:d})));
  const fallback=decisions.filter(x=>Boolean(x.detail.fallback));
  const scoreInRange=decisions.filter(x=>x.detail.scoring?.inRange);
  const scoreFound=scoreInRange.filter(x=>x.detail.scoring?.found);
  const scoreSelected=scoreInRange.filter(x=>x.detail.scoring?.selected);
  const saturated=turns.filter(t=>t.budgetExhausted);
  return {
   side,turns:turns.length,decisions:decisions.length,
   budgetExhaustedTurns:saturated.length,
   firstExhausted: saturated.length?{half:saturated[0].half,turn:saturated[0].turnCounters[side]}:null,
   fallbackDecisions:fallback.length,
   fallbackExpanded:turns.reduce((n,t)=>n+t.fallbackExpanded,0),
   scoring:{inRange:scoreInRange.length,found:scoreFound.length,selected:scoreSelected.length,certainFound:scoreFound.filter(x=>x.detail.scoring.bestSuccess===1).length},
   decisionsAfterSaturation:decisions.filter(x=>x.detail.remainingBefore===0).length,
   endWithBudget:decisions.filter(x=>x.detail.selected==='end'&&x.detail.remainingBefore>0).length,
   sampledFallback:fallback.slice(0,4).map(x=>({half:x.half,turn:x.turn,action:x.detail.selected,originalRemaining:x.detail.remainingBefore,expanded:x.detail.fallback.expanded})),
   scoringMisses:scoreInRange.filter(x=>!x.detail.scoring.found||!x.detail.scoring.selected).slice(0,5).map(x=>({half:x.half,turn:x.turn,action:x.detail.selected,remaining:x.detail.remainingBefore,found:x.detail.scoring.found,success:x.detail.scoring.bestSuccess}))
  };
 });
 summaries.push({seed,score:m.score,steps:m.steps,expanded:m.expanded,bySide});
}
console.log(JSON.stringify({version:'r05.2-v1',scenario:'Humains vs humains / niveau A / 8 tours par mi-temps / receveur 0',games:summaries},null,2));
