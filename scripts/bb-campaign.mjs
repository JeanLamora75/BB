import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {campaignPlan,runCampaignCase,summarizeCampaign} from '../dist/lab/campaign.js';
import {canonicalJson,csvTable} from '../dist/export/match.js';
import {hashCanonical} from '../dist/export/hash.js';
const args=process.argv.slice(2);
let interrupted=false;process.on('SIGINT',()=>{interrupted=true;});
try{
 if(args.length!==4||args[0]!=='--config'||args[2]!=='--out')throw Error('Usage: node scripts/bb-campaign.mjs --config fichier.json --out nouveau-dossier');
 const plan=campaignPlan(JSON.parse(await readFile(args[1],'utf8'))),dir=resolve(args[3]);
 await mkdir(dir);
 const manifest={plan,planHash:await hashCanonical(plan),runtime:{node:process.version,commit:process.env.GITHUB_SHA??null}};
 await writeFile(join(dir,'manifest.json'),canonicalJson(manifest),{flag:'wx'});
 const results=[];
 async function save(status){
  const report={schema:'bb-campaign-report-v1',status,manifest,results,summary:summarizeCampaign(plan,results)};
  await writeFile(join(dir,'report.tmp'),canonicalJson(report));await rename(join(dir,'report.tmp'),join(dir,'report.json'));
  return report;
 }
 await save('running');
 for(const c of plan.cases){
  if(interrupted)break;
  const r=await runCampaignCase(c);results.push(r);await save('running');
  console.log('BB-CAMPAIGN '+JSON.stringify({id:c.id,status:r.status,done:results.length,total:plan.cases.length}));
 }
 const summary=summarizeCampaign(plan,results);
 const report=await save(interrupted?'cancelled':summary.complete?'success':'incomplete');
 const columns=['pair','comparison','expected','successful','failed','missing','wins','draws','losses','matchPoints','scoreDifference','tdFor','tdAgainst','turnovers','expanded','complete',...(plan.request.versions?['goalsFor','goalsAgainst','opponentTurnovers']:[]),...(plan.request.versions?.includes('V2X')?['combatBudgetRefusals','v2xTurns','opponentCombatBudgetRefusals','opponentV2xTurns']:[])];
 const extra=['completeBlocks','plannedBlocks','estimate','lower95','upper95','reason'];
 const values=a=>[a.completeBlocks,a.plannedBlocks,a.estimate,a.interval?.lower??null,a.interval?.upper??null,a.reason];
 await writeFile(join(dir,'summary.csv'),csvTable([...columns,...extra],summary.cells.map(c=>[...columns.map(k=>c[k]),...values(c.analysis)])));
 await writeFile(join(dir,'mirror.csv'),csvTable(['comparison',...extra],summary.mirror.map(m=>[m.comparison,...values(m)])));
 await writeFile(join(dir,'matches.csv'),csvTable(['id','pair','comparison','block','orientation','seed','receiver','candidateSide','status','score0','score1','fingerprint','error',...(plan.request.versions?['versions','v2Budgets','v2xCombatBudgetRefusals','v2xTurns']:[])],plan.cases.map(c=>{const r=results.find(r=>r.id===c.id);return [c.id,c.pair,c.comparison,c.block,c.orientation,c.config.seed,c.config.receiver,c.candidateSide,r?.status??'missing',r?.score?.[0],r?.score?.[1],r?.fingerprint,r?.error,...(plan.request.versions?[c.config.versions,c.config.v2Budgets,r?.v2xCombatBudgetRefusals,r?.v2xTurns]:[])];})));
 console.log('BB-CAMPAIGN-SUMMARY '+JSON.stringify(report.summary));
 if(!summary.complete||interrupted)process.exitCode=1;
}catch(e){console.error(String(e));process.exitCode=1;}
