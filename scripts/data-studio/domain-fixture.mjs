import {readFile} from 'node:fs/promises';
import {initialState} from '../../src/data-studio/services/simulation.mjs';
import {saveRecord} from '../../src/data-studio/services/references.mjs';
const f=JSON.parse(await readFile(new URL('../../data/fixtures/domain-v2.json',import.meta.url),'utf8'));
export async function seedDomainFixture(c,p){
 const code=s=>p+'_'+s,q=(s,v)=>c.query(s,v);
 const effect=async(name,e)=>{
  const def={code:code(name),type:e.type,target:e.target??'character',metric:e.metric??null,reference_code:e.reference_code??null,value:e.value??null,modality:e.modality??'instant',duration:null,duration_condition_code:null};
  await saveRecord(c,'effects',def);return def.code;
 };
 for(const [name,faces] of [['brawl',f.brawl.faces],['potion',f.potion],['talisman',f.talisman.map(value=>value?[{type:'stat_delta',metric:'st',value,modality:'equipment'}]:[])]]){
  await q("INSERT INTO public.resolutions(code,method,dice_sides) VALUES($1,'dice',6)",[code(name)]);
  for(let i=0;i<faces.length;i++){
   const outcome=code(name+'_'+(i+1));await q('INSERT INTO public.outcomes(code,resolution_code,face,sort_order) VALUES($1,$2,$3,$3)',[outcome,code(name),i+1]);
   for(let j=0;j<faces[i].length;j++){const e=await effect(name+'_'+(i+1)+'_'+j,faces[i][j]);await q('INSERT INTO public.outcome_effects VALUES($1,$2,$3)',[outcome,e,j]);}
  }
 }
 await saveRecord(c,'triggers',{code:code('daily'),type:'daily'});
 await saveRecord(c,'conditions',{code:code('eligible'),target:'character',metric:'eligible',operator:'eq',value:true});
 await saveRecord(c,'events',{code:code('event'),trigger_code:code('daily'),condition_code:code('eligible'),resolution_code:code('brawl'),probability:f.brawl.probability*100,cooldown_days:f.brawl.cooldownDays,name_key:'test.brawl'});
 await saveRecord(c,'items',{code:code('potion'),name_key:'test.potion',kind:'consumable',resolution_code:code('potion'),price:f.potionPrice});
 await saveRecord(c,'items',{code:code('talisman'),name_key:'test.talisman',kind:'equipment',resolution_code:code('talisman'),price:0});
 await saveRecord(c,'sponsors',{code:code('sponsor'),name_key:'test.sponsor'});
 await saveRecord(c,'objectives',{code:code('objective'),sponsor_code:code('sponsor'),name_key:'test.objective',target:'team',metric:f.sponsor.metric,period:'match',period_matches:null,reward_policy:'best_tier'});
 for(const tier of f.sponsor.tiers){const e=await effect('reward_'+tier.threshold,{type:'stat_delta',target:'team',metric:'treasury',value:tier.value});await q('INSERT INTO public.objective_rewards VALUES($1,$2,$3,0)',[code('objective'),tier.threshold,e]);}
 const state=initialState();state.inventory[code('potion')]=f.potions;
 const payload={state,instance:{code:code('instance'),item_code:code('talisman'),resolution_code:code('talisman'),initial_outcome_code:null,equipped:false},attempts:{},notifications:[],matches:{1:{validated:false,accepted:false,facts:{},progress:0,reward_paid:0,settled:false}},receipts:{}};
 await q('INSERT INTO public.sim_teams(code,treasury,domain_state) VALUES($1,$2,$3::jsonb)',[code('team'),state.treasury,JSON.stringify(payload)]);
 return payload;
}
