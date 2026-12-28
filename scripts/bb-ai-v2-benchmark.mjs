import {performance} from 'node:perf_hooks';
import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {validateReplay} from '../dist/replay/replay.js';
import {carrierMovement,possessionMetrics} from './bb-benchmark-possession.mjs';
import {turnoverMetrics} from './bb-benchmark-turnovers.mjs';
import {activationMetrics} from './bb-benchmark-activations.mjs';
import {rerollMetrics} from './bb-benchmark-rerolls.mjs';
const count=Number(process.argv[2]??3);
if(!Number.isInteger(count)||count<1||count>100)throw Error('Nombre de graines : 1 à 100');
const teams=process.argv.includes('--all-races')?(await import('./bb-benchmark-teams.mjs')).BENCHMARK_TEAMS:[TEAMS[0]];
const experimental=process.argv.includes('--experimental');
const versions=experimental?(process.argv.includes('--compare')?[['V2X','V2X'],['V1','V2X'],['V2X','V1'],['V2','V2X'],['V2X','V2']]:[['V2X','V2X']]):process.argv.includes('--compare')?[['V2','V2'],['V1','V1'],['V1','V2'],['V2','V1']]:[['V2','V2']];
const budgetOption=process.argv.find(a=>a.startsWith('--budget='));
const v2Budget=budgetOption===undefined?undefined:Number(budgetOption.slice('--budget='.length));
if(v2Budget!==undefined&&(!Number.isSafeInteger(v2Budget)||v2Budget<1))throw Error('Budget V2 invalide');
const pairOption=process.argv.find(a=>a.startsWith('--budgets='));
const v2Budgets=pairOption?.slice('--budgets='.length).split(',').map(Number);
if(v2Budgets&&(budgetOption!==undefined||v2Budgets.length!==2||v2Budgets.some(n=>!Number.isSafeInteger(n)||n<1)))throw Error('--budgets=A,B : deux budgets positifs, exclusifs de --budget');
const option=process.argv.find(a=>a.startsWith('--tactics='));
const ids=option?.slice('--tactics='.length).split(',');
if(ids&&ids.length!==4)throw Error('--tactics=offA,defA,offB,defB');
const {tacticalLineup}=await import('./bb-ai-v2-tactical-lineup.mjs');
const rows=[];
for(const a of teams)for(const b of teams)for(const pair of versions)for(let seed=1;seed<=count;seed++)for(const receiver of [0,1]){
 const start=performance.now();
 const key={teams:[a.id,b.id],versions:pair,seed,receiver};
 try{
  const lineups=ids?[tacticalLineup(a,ids[0],ids[1]),tacticalLineup(b,ids[2],ids[3])]:undefined;
  const m=simulateMatch([a,b],['A','A'],seed,receiver,undefined,8,lineups,{versions:pair,...(v2Budget===undefined?{}:{v2Budget}),...(v2Budgets?{v2Budgets}:{})});
  validateReplay(m.replay);
  if(!m.statistics.scoreVerified||!m.aiDiagnostics.every(d=>d.ended)||!Array.isArray(m.v2Diagnostics)||!m.v2Diagnostics.every(d=>d.ended))throw Error('Match incomplet');
  const owner=id=>Number.isInteger(id)&&id>=0&&id<16&&id<a.players.length?0:Number.isInteger(id)&&id>=16&&id<32&&id-16<b.players.length?1:null;
  const sides=[0,1].map(side=>({side,version:pair[side],v2Budget:pair[side]!=='V1'?(v2Budgets?.[side]??v2Budget??null):null,movement:carrierMovement(m.replay.j2.frames,side),possession:possessionMetrics(m.replay.j2.frames,side),turnovers:turnoverMetrics(m.events,side),activations:activationMetrics(m.replay.j2.frames,side),rerolls:rerollMetrics(m.events,side,owner),
   v1Expansions:m.aiDiagnostics.filter(d=>d.side===side).reduce((n,d)=>n+d.expanded,0),
   v1FallbackExpansions:m.aiDiagnostics.filter(d=>d.side===side).reduce((n,d)=>n+(d.fallbackExpanded??0),0),
   ...(pair[side]==='V2X'?{v2xTurns:(m.v2xDiagnostics??[]).filter(d=>d.side===side),v2xBonusTurns:(m.v2xBonusDiagnostics??[]).filter(d=>d.side===side),v2xCombatBudgetRefusals:(m.v2xDiagnostics??[]).filter(d=>d.side===side).reduce((n,d)=>n+d.combatBudgetRefusals,0)}:{}),
   v2Units:m.v2Diagnostics.filter(d=>d.side===side).reduce((n,d)=>n+d.used,0),
   v2Strategies:m.v2Diagnostics.filter(d=>d.side===side).map(d=>d.strategyId??null),
   v2Intentions:m.v2Diagnostics.filter(d=>d.side===side).flatMap(d=>d.decisions.map(t=>t.decision.intention??'END')),
   v2Participation:m.v2Diagnostics.filter(d=>d.side===side).map(d=>({half:d.half,turns:d.turnCounters,bonus:d.bonus,reason:d.reason,...d.participation})),
   v2Stagnation:m.v2Diagnostics.filter(d=>d.side===side&&!d.bonus).map(d=>({half:d.half,turns:d.turnCounters,memory:d.stagnation??null,level:d.stagnationLevel??null})),
   v2Stops:m.v2Diagnostics.filter(d=>d.side===side).map(d=>d.reason),
   v2SearchStops:m.v2Diagnostics.filter(d=>d.side===side).map(d=>d.searchStop??null),
   v2PathCache:m.v2Diagnostics.filter(d=>d.side===side).flatMap(d=>d.decisions.flatMap(t=>t.searchAttempts??[])).reduce((a,t)=>({misses:a.misses+(t.cache?.misses??0),hits:a.hits+(t.cache?.hits??0),savedExpansions:a.savedExpansions+(t.cache?.savedExpansions??0)}),{misses:0,hits:0,savedExpansions:0}),
   v2SearchAttempts:m.v2Diagnostics.filter(d=>d.side===side).flatMap(d=>d.decisions.flatMap(t=>t.searchAttempts??[]))}));
  rows.push({...key,score:m.score,ms:performance.now()-start,sides});
 }catch(e){rows.push({...key,error:e.message,ms:performance.now()-start,v2Diagnostics:e.v2Diagnostics??[],...(pair.includes('V2X')?{v2xDiagnostics:e.v2xDiagnostics??[],v2xBonusDiagnostics:e.v2xBonusDiagnostics??[]}:{}),phase:e.phase??null,step:e.step??null});}
}
const summary=versions.map(pair=>{
 const selected=rows.filter(r=>r.versions.join('/')===pair.join('/')),ok=selected.filter(r=>!r.error);
 return {versions:pair,attempted:selected.length,completed:ok.length,errors:selected.length-ok.length,zeroZero:ok.filter(r=>r.score.every(n=>n===0)).length,zeroZeroRate:ok.length?ok.filter(r=>r.score.every(n=>n===0)).length/ok.length:null,tdBySide:[0,1].map(s=>ok.reduce((n,r)=>n+r.score[s],0)),td:ok.reduce((n,r)=>n+r.score[0]+r.score[1],0),wins:[0,1].map(s=>ok.filter(r=>r.score[s]>r.score[1-s]).length),draws:ok.filter(r=>r.score[0]===r.score[1]).length};
});
console.log(JSON.stringify({v2Budget:v2Budget??null,v2Budgets:v2Budgets??null,seeds:count,level:'A',turnsPerHalf:8,formation:ids??'autoSetup',summary,rows},null,2));
if(rows.some(r=>r.error))process.exitCode=1;
