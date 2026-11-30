import {Rng,Journal,instantiate,type Side,type Team} from '../index.js';
import {Drive,type Placement} from './drive.js';
import {TurnClock,weather,fame,validateSetup,type Weather} from './rules.js';
import {recoveryAtRestart,type KickEffect} from './kickoff.js';
type Exclusion={id:number;status:'ko'|'injured'|'ejected'|'heat'};
const other=(s:Side):Side=>s===0?1:0;
// Normal-turn integration harness. Kickoff landing and events must still be
// resolved by the rules engine before this is a full-match simulation.
export class MatchSession {
 #clock:TurnClock;#rng:Rng;#teams:readonly [Team,Team];#weather:Weather;
 #fame:readonly [number,number];#log=new Journal();#drive:Drive|null=null;
 #unavailable:Exclusion[]=[];#rerolls:[number,number]=[3,3];
 #prepared=false;
 #bribes:[number,number]=[0,0];
 constructor(teams:readonly [Team,Team],seed:number,firstReceiver:Side){
   this.#teams=teams;this.#rng=Rng.fromSeed(seed,0);this.#clock=new TurnClock(firstReceiver);
   const crowd:[number,number]=[this.#rng.die(6)+this.#rng.die(6),this.#rng.die(6)+this.#rng.die(6)];
   this.#fame=[fame(crowd[0],crowd[1]),fame(crowd[1],crowd[0])];
   this.#weather=weather(this.#rng.die(6)+this.#rng.die(6));
   this.#log.append('match-start',{crowd0:crowd[0],crowd1:crowd[1],weather:this.#weather});
 }
 get phase(){return this.#drive?.bonusActive?'bonus':this.#drive?.landingActive?'landing':this.#clock.phase;} get half(){return this.#clock.half;}
 get score(){return this.#clock.score;} get turns(){return this.#clock.turns;}
 get receiver(){return this.#clock.receiver;}get weather(){return this.#weather;}get fame(){return [...this.#fame];}
 get bribes(){return this.#drive?this.#drive.bribes:[...this.#bribes];}
 get drive(){return this.#drive;}get rerolls(){return this.#drive&&!this.#drive.closed?this.#drive.rerolls:[...this.#rerolls];}
 events(){return this.#log.snapshot();}
 #collect():void{
   if(!this.#drive)return;
   const cp=this.#drive.checkpoint();
   this.#rng=new Rng(cp.rngState);this.#rerolls=cp.rerolls;this.#bribes=cp.bribes;this.#weather=cp.weather;
   for(const e of this.#drive.events())this.#log.append(e.type,{...e.data});
   this.#unavailable=cp.players.filter(p=>p.status==='ko'||p.status==='injured'||p.status==='ejected').map(p=>({id:p.id,status:p.status as 'ko'|'injured'|'ejected'}));
   if(this.#clock.phase!=='finished'){
     const result=recoveryAtRestart(this.#unavailable.filter(p=>p.status==='ko').map(p=>p.id),cp.players.filter(p=>p.cell!==null).map(p=>p.id),this.#weather,this.#rng);
     for(const h of result.heat)this.#log.append('heat-roll',{player:h.id,roll:h.roll});
     this.#unavailable.push(...result.unavailable.map(id=>({id,status:'heat' as const})));
     const returned=new Set(result.returned);
     for(const k of result.recovery)this.#log.append('ko-roll',{player:k.id,roll:k.roll});
     this.#unavailable=this.#unavailable.filter(p=>p.status!=='ko'||!returned.has(p.id));
   }
   this.#drive=null;
 }
 prepare():readonly [readonly number[],readonly number[]]{
   if(this.#drive&&!this.#drive.closed)throw new Error('Drive actif');
   if(this.#prepared)throw new Error('Placement déjà préparé');
   this.#collect();
   if(this.#clock.phase==='half-time'){this.#clock.secondHalf();this.#rerolls=[3,3];this.#log.append('half-start',{half:2});}
   if(this.#clock.phase!=='setup')throw new Error('Match terminé');
   this.#prepared=true;
   return this.available();
 }
 available():readonly [readonly number[],readonly number[]]{
   return [0,1].map(s=>instantiate(this.#teams[s as Side],s as Side).map((_,i)=>s*16+i).filter(id=>!this.#unavailable.some(p=>p.id===id))) as [number[],number[]];
 }
 emptyRestart():void{
   if(!this.#prepared)throw new Error('Placement non préparé');
   const a=this.available();this.#clock.emptySetup([a[0].length,a[1].length]);
   this.#log.append('empty-setup',{available0:a[0].length,available1:a[1].length});
   this.#unavailable=this.#unavailable.filter(p=>p.status!=='heat');
   this.#unavailable=this.#unavailable.filter(p=>{
     if(p.status!=='ko'||this.#clock.phase==='finished')return true;
     const roll=this.#rng.die(6);this.#log.append('ko-roll',{player:p.id,roll});return roll<4;
   });
   this.#prepared=false;
 }
 startNormalFixture(setup:readonly [readonly Placement[],readonly Placement[]],ballCell:number,kickoff?:KickEffect):Drive{
   if(!this.#prepared||this.#clock.phase!=='setup')throw new Error('Placement non préparé');
   const a=this.available();
   if(!a[0].length||!a[1].length)throw new Error('Utiliser emptyRestart');
   for(const side of [0,1] as const){validateSetup(this.#clock.half===2?other(side):side,a[side].length,setup[side].map(p=>p.cell));if(setup[side].some(p=>!a[side].includes(p.id)))throw new Error('Joueur indisponible');}
   const receiver=this.#clock.receiver;
   const bonus=kickoff?.kind==='blitz';
   const first=bonus?other(receiver):this.#clock.turns[receiver]<8?receiver:other(receiver);
   const d=new Drive({teams:this.#teams,first,seed:0,rngState:this.#rng.state(),weather:this.#weather,reversed:this.#clock.half===2,setup,ballCell,unavailable:this.#unavailable,rerolls:this.#rerolls,bribes:this.#bribes,...(bonus?{bonusReceiver:receiver,onBonusEnd:()=>{this.#clock.beginDrive(receiver);return this.#clock.active!;}}:kickoff?{kickoff}:{}),onTurnEnd:scorer=>{this.#clock.finish(scorer??undefined);return this.#clock.active;}});
   if(!bonus)this.#clock.beginDrive(receiver);this.#drive=d;this.#prepared=false;
   return d;
 }
 finishFixture():void{if(this.#clock.phase!=='finished')throw new Error('Match non terminé');this.#collect();}
}
