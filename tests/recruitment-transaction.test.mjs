import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecruitmentTransaction} from '../server/recruitment/transaction.mjs';
const accountId='00000000-0000-4000-8000-000000000001',commandId='00000000-0000-4000-8000-000000000002',playerId='00000000-0000-4000-8000-000000000003';
const command={accountId,commandId,playerId,raceId:'human',price:100};
function fixture({rejectSettlement=false,rejectReceipt=false,rejectWrite=false}={}){
 let state={playerIds:[playerId],revision:1},receipt=null,pending=null,settlements=0,commits=0,rollbacks=0,errors=0;
 const client={async query(sql,args){
  if(sql==='BEGIN'){pending=null;return {};}
  if(sql==='COMMIT'){commits++;if(pending)receipt=pending;return {};}
  if(sql==='ROLLBACK'){rollbacks++;pending=null;return {};}
  if(sql.includes('read_command_receipt'))return {rows:[{receipt:receipt?.commandId===args[1]?receipt:null}]};
  if(sql.includes('settle_recruitment')){assert.deepEqual(args,[accountId,playerId,'human',100,2,50]);settlements++;if(rejectSettlement)throw Error('Tresorerie insuffisante');return {rows:[{result:{playerId,raceId:'human',price:100,salary:2,treasury:900,rosterCount:17}}]};}
  if(sql.includes('record_command_receipt')){if(rejectReceipt)throw Error('Receipt failure');pending={commandId:args[1],request_hash:args[2],result:JSON.parse(args[3])};return {};}
  throw Error('Unexpected SQL '+sql);
 }};
 const purchase=createRecruitmentTransaction({repository:{async withRaceLock(race,fn){assert.equal(race,'human');return fn({client});}},storage:{async readRace(){return state;},async writeRace(race,next){if(rejectWrite)throw Error('Disk failure');state=next;}},listRaceIds:async()=>['human'],loadConfig:async()=>({salaryRatePercent:2,maxReputationBonusPercent:50,periodHours:168}),onError:()=>errors++});
 return {purchase,inspect:()=>({state,receipt,settlements,commits,rollbacks,errors})};
}
test('purchase records replacement and removes offer',async()=>{const f=fixture();const r=await f.purchase(command);assert.equal(r.salary,2);assert.equal(f.inspect().receipt.result.salary,2);assert.equal(r.replacement.quantity,1);assert.equal(f.inspect().receipt.result.playerId,playerId);assert.deepEqual(f.inspect().state.playerIds,[]);assert.equal(f.inspect().state.revision,2);});
test('replay returns receipt without second settlement',async()=>{const f=fixture();const a=await f.purchase(command);assert.deepEqual(await f.purchase(command),a);assert.equal(f.inspect().settlements,1);});
test('changed command fingerprint is refused',async()=>{const f=fixture();await f.purchase(command);await assert.rejects(f.purchase({...command,price:101}),/déjà utilisé/);assert.equal(f.inspect().settlements,1);});
test('missing offer refuses a new command',async()=>{const f=fixture();await f.purchase(command);await assert.rejects(f.purchase({...command,commandId:'00000000-0000-4000-8000-000000000004'}),/Offre indisponible/);assert.equal(f.inspect().settlements,1);});
test('settlement refusal rolls back without removing offer',async()=>{const f=fixture({rejectSettlement:true});await assert.rejects(f.purchase(command),/Tresorerie/);assert.equal(f.inspect().rollbacks,1);assert.equal(f.inspect().receipt,null);assert.deepEqual(f.inspect().state.playerIds,[playerId]);});
test('receipt failure rolls back before JSON change',async()=>{const f=fixture({rejectReceipt:true});await assert.rejects(f.purchase(command),/Receipt failure/);assert.equal(f.inspect().commits,0);assert.equal(f.inspect().rollbacks,1);assert.deepEqual(f.inspect().state.playerIds,[playerId]);});
test('JSON failure after commit preserves successful receipt',async()=>{const f=fixture({rejectWrite:true});const a=await f.purchase(command);assert.deepEqual(await f.purchase(command),a);assert.equal(f.inspect().settlements,1);assert.equal(f.inspect().errors,2);assert.ok(f.inspect().receipt);});
test('invalid input rejected before settlement',async()=>{const f=fixture();await assert.rejects(f.purchase({...command,price:-1}),/Commande invalide/);assert.equal(f.inspect().settlements,0);});
