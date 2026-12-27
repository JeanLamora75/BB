import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
const games=[];
for(const seed of [1,2,3]){
 const m=simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],seed,0,undefined,8);
 if(!m.statistics.scoreVerified||!m.aiDiagnostics.every(t=>t.ended))throw Error('Match non verifie '+seed);
 const sides=[0,1].map(side=>{
 const turns=m.aiDiagnostics.filter(t=>t.side===side&&!t.bonus);
 const ds=turns.flatMap(t=>t.decisions);
 if(ds.some(d=>!d.candidateDiagnostic||!d.primarySelected))throw Error('Diagnostic R05.5 absent: reconstruire dist');
 const groups={};
 for(const d of ds){
 const g=groups[d.possession]??={decisions:0,primary:{},final:{},counts:{},positive:{},best:{},fallbackEnd:0,fallbackRecovery:0,quotaSum:0,carrierDistances:[],noPositive:0};
 g.decisions++;g.quotaSum+=d.candidateDiagnostic.quota;
 for(const [key,kind] of [['primary',d.primarySelected],['final',d.selected]])g[key][kind]=(g[key][kind]??0)+1;
 for(const key of ['counts','positive'])for(const [k,n] of Object.entries(d.candidateDiagnostic[key]))g[key][k]=(g[key][k]??0)+n;
 for(const [k,n] of Object.entries(d.candidateDiagnostic.best))g.best[k]=Math.max(g.best[k]??-Infinity,n);
 if(!Object.values(d.candidateDiagnostic.positive).some(n=>n>0))g.noPositive++;
 if(d.fallback){if(d.primarySelected==='end')g.fallbackEnd++;else g.fallbackRecovery++;}
 if(d.carrierDistance!=null)g.carrierDistances.push(d.carrierDistance);
 }
 return {side,groups,turns:turns.map(t=>({half:t.half,turn:t.turnCounters[side],reason:t.reason,actions:t.actions,decisions:t.decisions.map(d=>({possession:d.possession,distance:d.carrierDistance,eligible:d.eligiblePlayers,quota:d.candidateDiagnostic.quota,primary:d.primarySelected,final:d.selected,player:d.player,origin:d.origin,destination:d.destination,value:d.value,best:d.candidateDiagnostic.best,recovery:d.recovery,scoring:d.scoring,fallback:!!d.fallback}))}))};
 });
 games.push({seed,score:m.score,expanded:m.expanded,sides});
}
console.log(JSON.stringify({version:'r05.5-v1',games},null,2));
