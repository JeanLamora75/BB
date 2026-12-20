// One pending command per authenticated account, including across page reloads.
export function createTrainingRequest({request,accountId,storage=localStorage,locks=globalThis.navigator?.locks}){
 if(typeof accountId!=='string'||!accountId)throw Error('Authenticated account required');
 const key='rb-training-pending:'+accountId;
 let busy=false;
 function pending(){const raw=storage.getItem(key);if(!raw)return null;const command=JSON.parse(raw);if(!command?.playerId||!command.eventCode||!command.commandId)throw Error('Invalid pending command');return command;}
 async function submitLocked({playerId,eventCode,csrf,enabled}){
  if(enabled!==true)return {status:'refused',reason:'training_disabled'};
  if(busy)return {status:'busy'};
  let command=pending();
  if(command&&(command.playerId!==playerId||command.eventCode!==eventCode))return {status:'unresolved',command};
  if(!command){command={playerId,eventCode,commandId:crypto.randomUUID()};storage.setItem(key,JSON.stringify(command));}
  busy=true;
  try{
   const response=await request('/api/club/training',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...command,csrf})});
   const data=await response.json();
   if(response.ok&&data.occurred===true){storage.removeItem(key);return {status:'settled',result:data};}
   // Only an explicit authoritative refusal of this command clears the pending key.
   if(data.commandId===command.commandId&&data.settled===false&&data.definitive===true){storage.removeItem(key);return {status:'refused',reason:data.error};}
   return {status:'unresolved',command};
  }catch{return {status:'unresolved',command};}
  finally{busy=false;}
 }
 async function submit(args){
  if(args.enabled!==true)return {status:'refused',reason:'training_disabled'};
  if(!locks?.request)return {status:'refused',reason:'training_lock_unavailable'};
  return locks.request(key,{mode:'exclusive',ifAvailable:true},lock=>lock?submitLocked(args):{status:'busy'});
 }
 return {pending,submit};
}
