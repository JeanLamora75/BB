import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateAnticipation} from '../dist/ai/v2/anticipation-evaluation.js';
import {chooseAnticipationPolicy} from '../dist/ai/v2/anticipation-policy.js';
import {createAnticipationRegenerator} from '../dist/ai/v2/anticipation-actions.js';
test('incomplete generation is not a complete decision',()=>{
 const root={kind:'decision',mass:1,depth:0,generationIncomplete:true,omittedActions:0,alternatives:[{kind:'chance',action:{kind:'end-turn',reason:'choice'},mass:1,depth:0,branches:[],omittedMass:1,frontierOmittedMass:0,drawOmittedMass:0,pendingMass:1}]};
 const e=evaluateAnticipation(root,{half:1,turns:[1,0],score:[0,0]},0,{states:0,pathExpansions:0,perStatePaths:0});
 assert.equal(e.root.reason,'partial-decision');
 assert.equal(chooseAnticipationPolicy(e.root,e.bounds).action,null);
});
test('exhausted generation explicitly signals incomplete candidates',()=>{
 const g=createAnticipationRegenerator({states:0,pathExpansions:0,perStatePaths:0,destinations:0,macros:0,collective:{plans:0,entries:0,combat:0,pairs:0,coordinated:0}});
 const r=g.regenerate({side:0,activation:null,scorer:null,blocked:false,closed:false,landing:false,bonus:false,turnover:false});
 assert.equal(r.incomplete,true);
 assert.equal(r.actions[0].kind,'end-turn');
});
