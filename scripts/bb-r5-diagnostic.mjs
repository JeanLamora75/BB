import {mkdir,writeFile} from 'node:fs/promises';
import {campaignPlan,summarizeCampaign} from '../dist/lab/campaign.js';
import {labManifest} from '../dist/lab/config.js';
import {simulateMatch} from '../dist/ai/match.js';
import {AI_CONFIG} from '../dist/ai/paths.js';
import {FALLBACK_CONFIG} from '../dist/ai/fallback.js';
import {validateReplay} from '../dist/replay/replay.js';
import {tacticalReport} from '../dist/lab/tactical-report.js';
import {matchFingerprints,hashCanonical} from '../dist/export/hash.js';
const pair=process.argv[2],plan=campaignPlan({pairs:[pair],comparisons:['AA','BA','CA','CB','BB','CC'],masterSeed:2026113005,blocks:2});
await mkdir('r5-results',{recursive:true});
const rows=[],diagnostics=[];
const save=()=>writeFile('r5-results/report.json',JSON.stringify({schema:'bb-r5-diagnostic-v1',commit:process.env.GITHUB_SHA??null,plan,rows,diagnostics,summary:summarizeCampaign(plan,rows)},null,2));
for(const c of plan.cases){
 try{
  const m=labManifest(c.config),r=simulateMatch(m.teams,m.config.levels,m.config.seed,m.config.receiver);
  validateReplay(r.replay);
  if(r.aiDiagnostics.some(t=>!t.ended||t.expanded>AI_CONFIG[t.level].budget||t.fallbackExpanded>FALLBACK_CONFIG.maxExpanded||t.budgetStops!==0||t.reason==='end-turn'&&t.decisions.at(-1)?.fallback?.selected!=='end'))throw Error('Contrat budget ou fin de tour violé');
  const tactical=tacticalReport(r);
  if(tactical.players.some(p=>p.carrierMoves.some((n,i)=>n>p.moves[i])))throw Error('Compteur porteur incohérent');
  rows.push({id:c.id,status:'success',score:r.score,turns:r.turns,expanded:r.expanded,turnovers:r.statistics.teams.map(t=>t.turnovers),touchdowns:r.statistics.teams.map(t=>t.touchdowns),frames:r.replay.j2.frames.length,fingerprint:(await matchFingerprints(r)).combined,manifestHash:await hashCanonical(m)});
  diagnostics.push({id:c.id,actions:r.statistics.teams.map(t=>t.actions),passes:r.statistics.teams.map(t=>t.passesAttempted),tactical});
 }catch(e){rows.push({id:c.id,status:'failure',error:String(e),phase:e.phase??null,step:e.step??null,partial:e.partial??null,diagnostics:e.diagnostics??[]});}
 await save();
}
const summary=summarizeCampaign(plan,rows);
console.log('BB-R5-SUMMARY '+JSON.stringify({pair,expected:summary.expected,successful:summary.successful,failed:summary.failed,missing:summary.missing,cells:summary.cells}));
if(!summary.complete)process.exitCode=1;
