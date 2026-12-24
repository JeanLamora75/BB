import {expectedSalary} from '../../src/player-lifecycle/payroll.mjs';
import {loadPayrollConfig} from '../../src/player-lifecycle/payroll-config.mjs';
import {initializePortraitCache,renderPortraitMaster} from '../club/artwork.mjs';
export function createRecruitmentRead({pool,market,storage,loadConfig=loadPayrollConfig,loadPortraitStore=initializePortraitCache,renderMaster=renderPortraitMaster}){
 async function club(accountId){
  const {rows:[c]}=await pool.query("SELECT c.id,c.race_id,c.treasury,c.primary_color,c.secondary_color,(SELECT count(*)::int FROM public.players p WHERE p.club_id=c.id AND p.status='active') AS roster_count FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id WHERE m.account_id=$1 AND c.initialized_at IS NOT NULL",[accountId]);
  if(!c)throw Object.assign(Error('Club indisponible'),{status:403});return c;
 }
 async function read(accountId){
  const c=await club(accountId),state=await market.refresh(c.race_id),cfg=await loadConfig();
  const {rows}=await pool.query("SELECT id,first_name,last_name,race_id,position_id,age,ma,st,ag,av,skills,xp,reputation,value FROM public.players WHERE id=ANY($1::uuid[]) AND race_id=$2 AND status='active' AND club_id IS NULL AND team_id IS NULL",[state.playerIds,c.race_id]);
  return {raceId:c.race_id,treasury:c.treasury,rosterCount:c.roster_count,capacity:20,nextRenewalAt:state.nextRenewalAt,revision:state.revision,periodHours:cfg.periodHours,players:rows.map(p=>({...p,price:p.value,salary:expectedSalary(p.value,p.reputation,cfg)}))};
 }
 async function portrait(accountId,id,size){
  const c=await club(accountId),state=await storage.readRace(c.race_id);
  const {rows:[p]}=await pool.query("SELECT id,race_id,gender,position_id,club_id,portrait_config,portrait_path FROM public.players WHERE id=$1 AND race_id=$2 AND ((club_id IS NULL AND team_id IS NULL AND status='active' AND id=ANY($3::uuid[])) OR (club_id=$4 AND status='active'))",[id,c.race_id,state?.playerIds??[],c.id]);
  if(!p?.portrait_config)return null;
  const store=await loadPortraitStore(),master=await store.read(p);
  if(!master)return null;
  const context=p.gender==='male'&&p.position_id?{position:p.position_id,helmet_visible:'0',...(p.club_id?{team_primary:c.primary_color??'',team_secondary:c.secondary_color??''}:{})}:undefined;
  return renderMaster(store,master,p,{size,format:'webp',lossless:false,quality:85},context);
 }
 return {read,portrait};
}
