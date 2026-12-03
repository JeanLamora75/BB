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
