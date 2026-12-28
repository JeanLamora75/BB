import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {campaignPlan,summarizeCampaign,runCampaignCase} from '../dist/lab/campaign.js';
const request={pairs:['HO'],comparisons:['BA'],masterSeed:17,blocks:1};
test('L07-D eight orientations balance assignment, side and reception',()=>{
 const p=campaignPlan(request);assert.equal(p.cases.length,8);assert.equal(new Set(p.cases.map(c=>c.id)).size,8);
 assert.equal(new Set(p.cases.map(c=>c.config.seed)).size,1);
 assert.equal(new Set(p.cases.map(c=>[c.config.teams.join(''),c.config.levels.join(''),c.config.receiver].join(':'))).size,8);
 for(const c of p.cases)assert.equal(c.config.levels[c.candidateSide],'B');
 assert.deepEqual(p,campaignPlan(request));assert.equal(p.qualification,'diagnostic-only');
 for(const x of [{...request,blocks:11},{...request,pairs:['HO','HO']},{...request,qualification:'G5'},{...request,masterSeed:-1}])assert.throws(()=>campaignPlan(x));
});
test('L07-D failures and missing matches are not scored as wins or draws',()=>{
 const p=campaignPlan(request),c=p.cases[0];
 const success={id:c.id,status:'success',score:c.candidateSide===0?[2,0]:[0,2],turns:[8,8],expanded:100,turnovers:[1,2],touchdowns:[2,0],frames:10,fingerprint:'x',manifestHash:'y'};
 const failure={id:p.cases[1].id,status:'failure',error:'fixture',phase:null,step:null,partial:null,diagnostics:[]};
 const s=summarizeCampaign(p,[success,failure]);assert.equal(s.successful,1);assert.equal(s.failed,1);assert.equal(s.missing,6);assert.equal(s.complete,false);assert.equal(s.cells[0].wins,1);
 assert.throws(()=>summarizeCampaign(p,[success,success]));assert.throws(()=>summarizeCampaign(p,[{...success,id:'unknown'}]));
 assert.equal(summarizeCampaign(p,[]).cells[0].matchPoints,null);
});
test('L07-D real campaign CLI preserves all eight results and refuses overwrite',async()=>{
 const root=await mkdtemp(join(tmpdir(),'bb-campaign-'));
 try{
  const file=join(root,'config.json'),out=join(root,'out');await writeFile(file,JSON.stringify(request));
  const args=['scripts/bb-campaign.mjs','--config',file,'--out',out];
  execFileSync(process.execPath,args,{encoding:'utf8'});
  const r=JSON.parse(await readFile(join(out,'report.json'),'utf8'));
  assert.equal(r.status,'success');assert.equal(r.summary.successful,8);assert.equal(r.summary.missing,0);assert.equal(r.summary.failed,0);
  assert.deepEqual(r.results[0],await runCampaignCase(campaignPlan(request).cases[0]));
  assert.equal((await readFile(join(out,'matches.csv'),'utf8')).trim().split(/\r?\n/).length,9);
  assert.throws(()=>execFileSync(process.execPath,args,{stdio:'pipe'}));
 }finally{await rm(root,{recursive:true,force:true});}
});

test('V2X campaign preserves candidate and opponent versions and budgets across all orientations',()=>{
 for(const versions of [['V2X','V1'],['V2','V2X'],['V2X','V2X']]){
  const q={...request,versions,v2Budgets:[4096,2048]},p=campaignPlan(q);
  assert.deepEqual(p,campaignPlan(p.request));
  for(const c of p.cases){
   assert.equal(c.config.versions[c.candidateSide],versions[0]);
   assert.equal(c.config.versions[1-c.candidateSide],versions[1]);
   assert.equal(c.config.v2Budgets[c.candidateSide],4096);
   assert.equal(c.config.v2Budgets[1-c.candidateSide],2048);
  }
 }
 assert.throws(()=>campaignPlan({...request,versions:['V3','V1']}));
 assert.throws(()=>campaignPlan({...request,v2Budgets:[4096,2048]}));
});
test('V2X campaign separates opponent metrics and excludes failures from sporting results',()=>{
 const p=campaignPlan({...request,versions:['V1','V2X']});
 const c=p.cases.find(c=>c.candidateSide===1);
 const success={id:c.id,status:'success',score:[2,1],turns:[8,8],expanded:100,turnovers:[3,1],touchdowns:[2,1],frames:10,fingerprint:'x',manifestHash:'y',v2xCombatBudgetRefusals:[7,0],v2xTurns:[8,0]};
 const failure={id:p.cases.find(x=>x.id!==c.id).id,status:'failure',error:'fixture',phase:null,step:null,partial:null,diagnostics:[]};
 const s=summarizeCampaign(p,[success,failure]),cell=s.cells[0];
 assert.equal(cell.combatBudgetRefusals,null);assert.equal(cell.opponentCombatBudgetRefusals,7);
 assert.equal(cell.opponentV2xTurns,8);assert.equal(cell.goalsFor,1);assert.equal(cell.goalsAgainst,2);
 assert.equal(cell.opponentTurnovers,3);assert.equal(cell.losses,1);assert.equal(cell.failed,1);
 assert.equal(cell.analysis.estimate,null);assert.equal(cell.analysis.interval,null);
});

test('V2X campaign rejects absent or invalid counters instead of reporting zero',()=>{
 const p=campaignPlan({...request,versions:['V2X','V1']}),c=p.cases[0];
 const r={id:c.id,status:'success',score:[0,0],turns:[8,8],expanded:0,turnovers:[0,0],touchdowns:[0,0],frames:1,fingerprint:'x',manifestHash:'y'};
 assert.throws(()=>summarizeCampaign(p,[r]),/Diagnostics V2X/);
 assert.throws(()=>summarizeCampaign(p,[{...r,v2xCombatBudgetRefusals:[-1,0],v2xTurns:[8,0]}]),/Diagnostics V2X/);
 const wrongSide=1-c.candidateSide,counts=[0,0];counts[wrongSide]=1;
 assert.throws(()=>summarizeCampaign(p,[{...r,v2xCombatBudgetRefusals:counts,v2xTurns:[0,0]}]),/Diagnostics V2X/);
});
