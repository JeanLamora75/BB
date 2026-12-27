import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {readFileSync} from 'node:fs';
import {snapshotLineup} from '../dist/ai/lineup.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const team=TEAMS[0];
function formation(id){
 const t=catalog.tactics.find(q=>q.id===id);
 const n=Math.min(11,team.players.length);
 const line=s=>s.cell%26===12&&Math.floor(s.cell/26)>=4&&Math.floor(s.cell/26)<=10;
 const slots=[...t.slots.filter(line),...t.slots.filter(s=>!line(s))].slice(0,n);
 return {...t,starters:slots.map((s,i)=>({cell:s.cell,player_id:team.players[i].id})),substitutes:team.players.slice(n).map(p=>p.id)};
}
const lineup=snapshotLineup(team,{catalogVersion:'benchmark-v1',offensive:formation('off_balanced'),defensive:formation('def_wall')});
const games=[];
for(const seed of [1,2,3])for(const receiver of [0,1]){
 const m=simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],seed,receiver,undefined,8,[lineup,lineup]);
 if(!m.statistics.scoreVerified||!m.aiDiagnostics.every(t=>t.ended))throw Error('Match non verifie '+seed);
 const sides=[0,1].map(side=>{
 const turns=m.aiDiagnostics.filter(t=>t.side===side&&!t.bonus);
 if(turns.some(t=>!t.strategyId))throw Error('Contexte tactique absent');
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
 return {side,groups,turns:turns.map(t=>({strategyId:t.strategyId,half:t.half,turn:t.turnCounters[side],reason:t.reason,actions:t.actions,decisions:t.decisions.map(d=>({coordination:d.coordination,carrierAudit:d.carrierAudit,possession:d.possession,distance:d.carrierDistance,eligible:d.eligiblePlayers,quota:d.candidateDiagnostic.quota,primary:d.primarySelected,final:d.selected,player:d.player,origin:d.origin,destination:d.destination,value:d.value,best:d.candidateDiagnostic.best,recovery:d.recovery,scoring:d.scoring,fallback:!!d.fallback}))}))};
 });
 games.push({seed,receiver,score:m.score,expanded:m.expanded,sides});
}
console.log(JSON.stringify({version:'r07.9-v1',scenario:'off_balanced / def_wall',games},null,2));
