import {readFile} from 'node:fs/promises';
const fixture=JSON.parse(await readFile(new URL('../../data/fixtures/ds05.json',import.meta.url),'utf8'));
export async function seedFixture(c,p,{accept=true}={}) {
  if(!/^(?:tr|lab)_[a-f0-9]{32}$/.test(p))throw Error('invalid fixture prefix');
  const code=s=>p+'_'+s;
  const q=(s,v)=>c.query(s,v);
  const effect=async (name,e)=>{await q('INSERT INTO public.effects(code,type,target,value,duration_matches) VALUES($1,$2,$3,$4,$5)',[code(name),e.type,e.type==='treasury_delta'?'team':'character',e.value,e.duration??null]);return code(name);};
  for(const [name,faces] of [['brawl',fixture.brawl.faces],['potion',fixture.potion],['talisman',fixture.talisman.map(value=>[{type:'strength_delta',value}])]]){
    await q("INSERT INTO public.resolutions(code,method,dice_sides) VALUES($1,'dice',6)",[code(name)]);
    for(let i=0;i<faces.length;i++){
      const outcome=code(name+'_'+(i+1));
      await q('INSERT INTO public.outcomes(code,resolution_code,face,sort_order) VALUES($1,$2,$3,$3)',[outcome,code(name),i+1]);
      for(let j=0;j<faces[i].length;j++){const e=await effect(name+'_'+(i+1)+'_'+j,faces[i][j]);await q('INSERT INTO public.outcome_effects VALUES($1,$2,$3)',[outcome,e,j]);}
    }
  }
  await q("INSERT INTO public.triggers(code,type) VALUES($1,'daily')",[code('daily')]);
  await q("INSERT INTO public.conditions(code,metric,operator,value) VALUES($1,'eligible','eq','true'::jsonb)",[code('eligible')]);
  await q('INSERT INTO public.events(code,trigger_code,condition_code,resolution_code,probability,cooldown_days,name_key) VALUES($1,$2,$3,$4,$5,$6,$7)',[code('event'),code('daily'),code('eligible'),code('brawl'),fixture.brawl.probability,fixture.brawl.cooldownDays,'test.brawl']);
  await q("INSERT INTO public.items(code,name_key,kind,resolution_code,price) VALUES($1,'test.potion','consumable',$2,$3),($4,'test.talisman','equipment',$5,0)",[code('potion'),code('potion'),fixture.potionPrice,code('talisman'),code('talisman')]);
  await q("INSERT INTO public.sponsors VALUES($1,'test.sponsor')",[code('sponsor')]);
  await q("INSERT INTO public.objectives VALUES($1,$2,'test.objective',$3,'match','best_tier')",[code('objective'),code('sponsor'),fixture.sponsor.metric]);
  for(const t of fixture.sponsor.tiers){const e=await effect('reward_'+t.threshold,{type:'treasury_delta',value:t.value});await q('INSERT INTO public.objective_rewards VALUES($1,$2,$3,0)',[code('objective'),t.threshold,e]);}
  const team=(await q('INSERT INTO public.sim_teams(code,treasury) VALUES($1,$2) RETURNING id',[code('team'),fixture.team.treasury])).rows[0].id;
  const character=(await q('INSERT INTO public.sim_characters(team_id,code,health,base_strength,reputation) VALUES($1,$2,$3,$4,$5) RETURNING id',[team,code('character'),fixture.character.health,fixture.character.base_strength,fixture.character.reputation])).rows[0].id;
  await q('INSERT INTO public.sim_inventory(team_id,item_code,quantity) VALUES($1,$2,$3)',[team,code('potion'),fixture.potions]);
  const item=(await q('INSERT INTO public.sim_item_instances(team_id,item_code,resolution_code) VALUES($1,$2,$2) RETURNING id',[team,code('talisman')])).rows[0].id;
  const match=(await q('INSERT INTO public.sim_matches(team_id,code) VALUES($1,$2) RETURNING id',[team,code('match')])).rows[0].id;
  const objective=accept?(await q('INSERT INTO public.active_objectives(objective_code,team_id,match_id) VALUES($1,$2,$3) RETURNING id',[code('objective'),team,match])).rows[0].id:null;
  return {prefix:p,team,character,item,match,objective};
}
