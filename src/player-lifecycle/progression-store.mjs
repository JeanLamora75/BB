// Server-side progression persistence. Pass a dedicated PostgreSQL pool.
import {loadSharedReferences} from '../../scripts/shared-references.mjs';
import {applyImprovement,unlockProgression,legalChoices,resolvePendingRoll} from './progression.mjs';
import {randomInt} from 'node:crypto';

async function lockedPlayer(pool,id,operation) {
  const refs=await loadSharedReferences();
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    const {rows}=await client.query(
      'SELECT id, profile_id, status, xp, ma, st, ag, av, skills, value, progression FROM public.players WHERE id=$1 FOR UPDATE',[id]);
    const player=rows[0];
    if(!player||player.status!=='active')throw new Error('Active player not found');
    const profile=refs.player_profiles.profiles.find(p=>p.id===player.profile_id);
    if(!profile)throw new Error('Unknown player profile');
    const result=await operation(client,player,profile,refs.skills.skills);
    await client.query('COMMIT');
    return result;
  }catch(error){
    await client.query('ROLLBACK');
    throw error;
  }finally{client.release();}
}

// Only for already credited XP. Official match credit is deliberately deferred.
export async function persistUnlockedProgression(pool,id) {
  return lockedPlayer(pool,id,async(client,player,profile,skills)=>{
    const unlocked=unlockProgression(player.xp,player.progression,()=>randomInt(6)/6);
    const progression=resolvePendingRoll({...player,progression:unlocked},profile,skills,()=>randomInt(2**48-1)/(2**48-1)).progression;
    if(JSON.stringify(progression)!==JSON.stringify(player.progression)){
      await client.query('UPDATE public.players SET progression=$2::jsonb WHERE id=$1',[id,JSON.stringify(progression)]);
    }
    return progression;
  });
}

// Call only after server-side authorization of the manager for this player.
export async function persistImprovement(pool,id,level,choice) {
  return lockedPlayer(pool,id,async(client,player,profile,skills)=>{
    const result=resolvePendingRoll(applyImprovement(player,profile,skills,level,choice),profile,skills,()=>randomInt(2**48-1)/(2**48-1));
    await client.query(
      'UPDATE public.players SET ma=$2, st=$3, ag=$4, av=$5, skills=$6::text[], value=$7, progression=$8::jsonb WHERE id=$1',
      [id,result.ma,result.st,result.ag,result.av,result.skills,result.value,JSON.stringify(result.progression)]);
    return result;
  });
}

export async function readLegalImprovements(pool,id) {
  return lockedPlayer(pool,id,async(_client,player,profile,skills)=>legalChoices(player,profile,skills));
}
