import {loadPayrollConfig} from '../../src/player-lifecycle/payroll-config.mjs';
export function createPayrollScan(pool,{onError=error=>console.error('Payroll:',error),loadConfig=loadPayrollConfig}={}){
 return async function scan(){
  try{
   const cfg=await loadConfig();
   const {rows}=await pool.query('SELECT * FROM bb_game.list_due_payroll($1::integer)',[cfg.periodHours]);
   for(const {club_id} of rows){
    try{await pool.query('SELECT bb_game.settle_payroll($1::uuid,$2::numeric,$3::numeric,$4::integer)',[club_id,cfg.salaryRatePercent,cfg.maxReputationBonusPercent,cfg.periodHours]);}
    catch(error){onError(error);}
   }
  }catch(error){onError(error);}
 };
}
