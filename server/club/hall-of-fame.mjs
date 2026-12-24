import {thresholds,ranks} from '../../src/player-lifecycle/progression.mjs';
const fail=()=>{throw Object.assign(Error('Filtres Hall of Fame invalides'),{status:400});};
const fields='id,first_name,last_name,nickname,race_id,position_id,profile_id,gender,age,status,portrait_path,portrait_config,ma,st,ag,av,skills,xp,progression,reputation,value,salary,matches_played,touchdowns,completions,interceptions,casualties,mvp_awards,knockouts,kills,catches,ejections,niggling_injuries,injury_code';
export function createHallOfFameService(pool){
 return {
  async list(filters={}){
   const {status='retired',race,position,rank,reputationMin,reputationMax,name,limit=50,offset=0}=filters;
   if(!['retired','dead'].includes(status)||!Number.isSafeInteger(limit)||limit<1||limit>100||!Number.isSafeInteger(offset)||offset<0)fail();
   const args=[status],where=['status=$1'],param=v=>'$'+args.push(v);
   for(const [column,value] of [['race_id',race],['position_id',position]]){
    if(value!==undefined){if(typeof value!=='string'||!value.trim()||value.length>100)fail();where.push(column+'='+param(value));}
   }
   if(rank!==undefined){const i=ranks.indexOf(rank);if(i<0)fail();where.push('xp>='+param(i===0?0:thresholds[i-1]));if(i<thresholds.length)where.push('xp<'+param(thresholds[i]));}
   for(const [op,value] of [['>=',reputationMin],['<=',reputationMax]]){
    if(value!==undefined){if(!Number.isInteger(value)||value<0||value>100)fail();where.push('reputation'+op+param(value));}
   }
   if(reputationMin!==undefined&&reputationMax!==undefined&&reputationMin>reputationMax)fail();
   if(name!==undefined){if(typeof name!=='string'||name.length>100)fail();if(name.trim())where.push("strpos(lower(concat_ws(' ',first_name,last_name,nickname)),lower("+param(name.trim())+"))>0");}
   const clause=where.join(' AND ');
   const {rows}=await pool.query('SELECT '+fields+',count(*) OVER() AS total FROM public.players WHERE '+clause+' ORDER BY reputation DESC NULLS LAST,xp DESC,last_name,first_name,id LIMIT '+param(limit)+' OFFSET '+param(offset),args);
   let total=Number(rows[0]?.total??0);
   if(!rows.length&&offset>0){const {rows:[count]}=await pool.query('SELECT count(*) AS total FROM public.players WHERE '+clause,args.slice(0,-2));total=Number(count.total);}
   return {total,limit,offset,players:rows.map(({total,...player})=>player)};
  },
  async get(id){
   if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))fail();
   const {rows:[player]}=await pool.query("SELECT "+fields+" FROM public.players WHERE id=$1::uuid AND status IN ('retired','dead')",[id]);
   return player??null;
  }
 };
}
