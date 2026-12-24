import {createHash} from 'node:crypto';
export function recruitmentRepository(pool){
 return {
  async withRaceLock(raceId,fn){
   const key=createHash('sha256').update('BB recruitment:'+raceId).digest().readInt32BE(0);
   const client=await pool.connect();let locked=false,discard=false;
   try{
    await client.query('SELECT pg_advisory_lock($1::integer,$2::integer)',[55434,key]);locked=true;
    return await fn({client,async freeIds(){
     const {rows}=await client.query('SELECT id FROM public.players WHERE race_id=$1 AND team_id IS NULL AND club_id IS NULL AND status=\'active\' ORDER BY id',[raceId]);
     return rows.map(row=>row.id);
    }});
   }catch(error){if(!locked)discard=true;throw error;}
   finally{
    if(locked)try{const {rows}=await client.query('SELECT pg_advisory_unlock($1::integer,$2::integer) AS released',[55434,key]);if(!rows[0]?.released)discard=true;}catch{discard=true;}
    client.release(discard);
   }
  }
 };
}
