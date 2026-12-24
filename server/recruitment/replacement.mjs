import {randomInt} from 'node:crypto';

// Called inside the existing per-race lock, before ordinary market refill.
// The generation adapter owns R2 permissions and receipt verification.
export function createReplacementProcessor({storage,createSession,compatiblePositions,random=randomInt,onError=()=>{}}){
 return async function processReplacements(raceId,db,initial){
  let state=initial;
  if(!state)return {state,pendingCount:0};
  const {rows}=await db.client.query('SELECT * FROM bb_game.list_recruitment_obligations($1)',[raceId]);
  for(const obligation of rows){
   const key=obligation.club_id+':'+obligation.command_id;
   let record=state.replacements?.[key];
   if(record?.status==='completed')continue;
   let session;
   try{
    session=await createSession();
    if(!record){
     const positions=await compatiblePositions(raceId);
     if(!positions.length)throw Error('PROFILE_UNAVAILABLE');
     const preview=await session('preview',{race:raceId,position:positions[random(positions.length)],quantity:1,malePercent:random(2)*100,careerRank:'random'});
     if(preview.batch.players.length!==1)throw Error('REPLACEMENT_GENERATION_FAILED');
     const {batch,receipt}=session.exportDraft();
     record={status:'prepared',raceId,playerId:batch.players[0].id,generationId:batch.id,batch,receipt};
     const next={...state,replacements:{...state.replacements,[key]:record},revision:state.revision+1};
     await storage.writeRace(raceId,next);state=next;
    }else{
     session.restoreDraft({batch:record.batch,receipt:record.receipt});
    }
    const result=await session('confirm',{receipt:record.receipt});
    if(result.id!==record.generationId||result.quantity!==1||result.ids[0]!==record.playerId)throw Error('REPLACEMENT_RECEIPT_MISMATCH');
    const free=new Set(await db.freeIds());
    const ids=state.playerIds.filter(id=>free.has(id));
    if(free.has(record.playerId)&&!ids.includes(record.playerId))ids.push(record.playerId);
    const completed={status:'completed',raceId,playerId:record.playerId,generationId:record.generationId};
    const next={...state,playerIds:ids,replacements:{...state.replacements,[key]:completed},revision:state.revision+1};
    await storage.writeRace(raceId,next);state=next;
   }catch(error){onError(error);}
   finally{await session?.close();}
  }
  return {state,pendingCount:rows.filter(o=>state.replacements?.[o.club_id+':'+o.command_id]?.status!=='completed').length};
 };
}
