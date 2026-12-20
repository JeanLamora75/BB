import {loadTrainingConfiguration} from './training-config.mjs';

const activities=Object.freeze([
 {id:'strength',metric:'st',eventCode:'eve_327163abb9c34b0f8c7dc99b82c56eb0'},
 {id:'agility',metric:'ag',eventCode:'eve_70a31e9a340b4af8bc0456bdc6b5b982'},
 {id:'movement',metric:'ma',eventCode:'eve_61c34547610041149b76a8875e1926e8'}
]);

export function createTrainingReadService(pool){
 return {async read(accountId){
  const {rows:[club]}=await pool.query('SELECT c.id,c.treasury FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id WHERE m.account_id=$1 AND c.initialized_at IS NOT NULL',[accountId]);
  if(!club)throw Object.assign(Error('Club indisponible'),{status:403});
  const result=[];
  for(const activity of activities){
   try{
    const config=await loadTrainingConfiguration(pool,activity.eventCode);
    if(config.metric!==activity.metric)throw Object.assign(Error('Configuration invalide'),{status:409});
    // The validator enforces the six-face outcome distribution.
    result.push({...activity,valid:true,treasuryCost:config.treasuryCost,fatigueCost:config.fatigueCost,
     probabilities:config.probabilities,injuryDurations:config.injuryDurations,bonus:config.bonus});
   }catch(error){
    if(![400,409].includes(error.status))throw error;
    result.push({...activity,valid:false,reason:'invalid_configuration'});
   }
  }
  return {treasury:club.treasury,activities:result,enabled:false};
 }};
}
