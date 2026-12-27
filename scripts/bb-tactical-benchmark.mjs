import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {TEAMS,coords} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {carrierMovement,possessionMetrics} from './bb-benchmark-possession.mjs';
import {turnoverMetrics} from './bb-benchmark-turnovers.mjs';
import {rerollMetrics} from './bb-benchmark-rerolls.mjs';
import {rerollStockMetrics} from './bb-benchmark-reroll-stock.mjs';
import {activationMetrics} from './bb-benchmark-activations.mjs';
import {snapshotLineup} from '../dist/ai/lineup.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const count=Number(process.argv[2]??3);
if(!Number.isInteger(count)||count<1||count>100)throw Error('Nombre de graines : 1 à 100');
const allRaces=process.argv.includes('--all-races');
const teams=allRaces?(await import('./bb-benchmark-teams.mjs')).BENCHMARK_TEAMS:[TEAMS[0]];
function lineup(team,off,def){
 const formation=id=>{
  const t=catalog.tactics.find(q=>q.id===id);
  const n=Math.min(11,team.players.length);
  const line=s=>s.cell%26===12&&Math.floor(s.cell/26)>=4&&Math.floor(s.cell/26)<=10;
  const slots=[...t.slots.filter(line),...t.slots.filter(s=>!line(s))].slice(0,n);
  return {...t,starters:slots.map((s,i)=>({cell:s.cell,player_id:team.players[i].id})),substitutes:team.players.slice(n).map(p=>p.id)};
 };
 return snapshotLineup(team,{catalogVersion:'benchmark-v1',offensive:formation(off),defensive:formation(def)});
}
// Aggregate nested counters without averaging per-match ratios.
function accumulate(target,source){
 for(const [key,value] of Object.entries(source)){
  if(typeof value==='number')target[key]=(target[key]??0)+value;
  else accumulate(target[key]??=Object.create(null),value);
 }
}
const rows=[];
const totalMatches=teams.length**2*catalog.tactics.length*count*2;
let processed=0;
console.error(`Benchmark : ${totalMatches} matchs à simuler`);
for(const team of teams)for(const opponentTeam of teams)for(const t of catalog.tactics){
 const baseline=lineup(opponentTeam,'off_balanced','def_wall');
 const candidate=lineup(team,t.mode==='offensive'?t.id:'off_balanced',t.mode==='defensive'?t.id:'def_wall');
 const telemetry=[0,1].map(side=>({side,turnovers:Object.create(null),rerolls:Object.create(null),rerollStock:Object.create(null),activations:Object.create(null),scoring:{samples:0,inRange:0,found:0,selected:0,selectedWithoutFallback:0,selectedWithFallback:0,certainFound:0,bestSuccessSum:0},recovery:{samples:0,candidates:0,found:0,bestForwardSum:0,selected:0,selectedNetSum:0,selectedSuccessSum:0,selectedWithFallback:0}}));
 const owner=id=>Number.isInteger(id)&&id>=0&&id<16&&id<team.players.length?0:Number.isInteger(id)&&id>=16&&id<32&&id-16<opponentTeam.players.length?1:null;
 const row={forward:0,backward:0,lateral:0,net:0,movements:0,possessionTurns:0,observedLosses:0,opponentRecoveries:0,tactic:t.id,matches:0,errors:0,activeTurns:0,decisions:0,moves:0,left:0,center:0,right:0,widthSum:0,passes:0,movePasses:0,passCandidates:0,attempted:0,completed:0,intercepted:0,blocks:0,blitzes:0,zeroZero:0,td:0,against:0,ms:0,maxMs:0};
 for(let seed=1;seed<=count;seed++)for(const receiver of [0,1]){
  const start=performance.now();
  try{
   const m=simulateMatch([team,opponentTeam],['A','A'],seed,receiver,undefined,8,[candidate,baseline]);
   if(!m.statistics.scoreVerified||!m.aiDiagnostics.every(d=>d.ended))throw Error('Match incomplet');
   const samples=telemetry.map(({side})=>({turnovers:turnoverMetrics(m.events,side),rerolls:rerollMetrics(m.events,side,owner),rerollStock:rerollStockMetrics(m.events,side,owner),activations:activationMetrics(m.replay.j2.frames,side)}));
   for(let i=0;i<samples.length;i++)for(const [key,value] of Object.entries(samples[i]))accumulate(telemetry[i][key],value);
   // Count decision opportunities, not unique turns or executed touchdowns.
   for(const d of m.aiDiagnostics){
    if(d.bonus)continue;
    const s=telemetry[d.side].scoring;
    for(const a of d.decisions){
     const recovery=a.recovery;
     if(recovery){
      const t=telemetry[d.side].recovery;
      t.samples++;t.candidates+=recovery.candidates;
      t.found+=Number(recovery.candidates>0);t.bestForwardSum+=recovery.bestForward;
      if(recovery.selected){t.selected++;t.selectedNetSum+=recovery.selectedNet??0;t.selectedSuccessSum+=recovery.selectedSuccess??0;t.selectedWithFallback+=Number(Boolean(a.fallback));}
     }
     const q=a.scoring;if(!q)continue;
     s.samples++;s.inRange+=Number(q.inRange);s.found+=Number(q.found);s.selected+=Number(q.selected);
     if(q.selected){if(a.fallback)s.selectedWithFallback++;else s.selectedWithoutFallback++;}
     if(q.found&&Number.isFinite(q.bestSuccess)){s.bestSuccessSum+=q.bestSuccess;s.certainFound+=Number(q.bestSuccess===1);}
    }
   }
   const movement=carrierMovement(m.replay.j2.frames,0);
   const possession=possessionMetrics(m.replay.j2.frames,0);
   for(const [key,value] of Object.entries({...movement,...possession}))row[key]+=value;
   const stats=m.statistics.teams[0],opponent=m.statistics.teams[1];
   row.attempted+=stats.passesAttempted;row.completed+=stats.completedPasses??0;row.intercepted+=opponent.interceptions??0;
   row.matches++;if(m.score[0]===0&&m.score[1]===0)row.zeroZero++;row.td+=m.score[0];row.against+=m.score[1];
   for(const d of m.aiDiagnostics.filter(d=>d.side===0&&d.strategyId===t.id)){
    row.activeTurns++;
    for(const a of d.decisions){
     row.passCandidates+=a.passCandidates??0;
     if(a.selected==='end')continue;
     row.decisions++;
     if(a.selected==='pass')row.passes++;
     if(a.selected==='move-pass')row.movePasses++;
     if(a.selected==='block'||a.selected==='blitz')row.blocks++;
     if(a.selected==='blitz')row.blitzes++;
     if(a.destination===null||a.origin===null||a.destination===a.origin)continue;
     const [,y]=coords(a.destination),lateral=d.half===2?14-y:y;
     row.moves++;row.widthSum+=Math.abs(lateral-7);
     if(lateral<5)row.left++;else if(lateral>9)row.right++;else row.center++;
    }
   }
  }catch(e){row.errors++;console.error(team.id,opponentTeam.id,t.id,seed,receiver,e.message);}
  const elapsed=performance.now()-start;row.ms+=elapsed;row.maxMs=Math.max(row.maxMs,elapsed);
  processed++;
  if(processed%10===0||processed===totalMatches)console.error(`[${processed}/${totalMatches}] ${(100*processed/totalMatches).toFixed(1)}% — ${team.id}/${opponentTeam.id} — ${t.id}`);
 }
 const pct=n=>row.moves?Math.round(1000*n/row.moves)/10:null;
 rows.push({team:team.id,opponent:opponentTeam.id,tactic:row.tactic,matches:row.matches,errors:row.errors,activeTurns:row.activeTurns,decisions:row.decisions,moves:row.moves,leftPct:pct(row.left),centerPct:pct(row.center),rightPct:pct(row.right),width:row.moves?+(row.widthSum/row.moves).toFixed(2):null,passCandidates:row.passCandidates,directSelected:row.passes,compoundSelected:row.movePasses,attemptedMatchTotal:row.attempted,completedMatchTotal:row.completed,interceptedMatchTotal:row.intercepted,otherIncompleteMatchTotal:row.attempted-row.completed-row.intercepted,passPerTurn:row.activeTurns? +((row.passes+row.movePasses)/row.activeTurns).toFixed(2):null,blockPerTurn:row.activeTurns?+(row.blocks/row.activeTurns).toFixed(2):null,blitzSelected:row.blitzes,carrierForwardMatchTotal:row.forward,carrierBackwardMatchTotal:row.backward,carrierLateralMatchTotal:row.lateral,carrierNetMatchTotal:row.net,carrierMovementsMatchTotal:row.movements,possessionTurnsMatchTotal:row.possessionTurns,carrierNetPerPossessionTurn:row.possessionTurns?+(row.net/row.possessionTurns).toFixed(2):null,observedControlLossesMatchTotal:row.observedLosses,opponentControlGainsMatchTotal:row.opponentRecoveries,zeroZero:row.zeroZero,td:row.td,against:row.against,avgMs:Math.round(row.ms/(2*count)),maxMs:Math.round(row.maxMs),telemetry});
}
console.table(rows.map(({telemetry,...row})=>row));
console.log(JSON.stringify({seeds:count,level:'A',turnsPerHalf:8,team:teams[0].id,teams:teams.map(t=>t.id),rows},null,2));
if(rows.some(r=>r.errors||!r.activeTurns))process.exitCode=1;
