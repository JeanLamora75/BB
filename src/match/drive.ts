import type {TurnClock} from './rules.js';
import type {ScriptedProjectionRng} from './projection-rng.js';
import {Board,cell,coords,neighbors,instantiate,Journal,Rng,SKILLS,type Team,type Side,type Player} from '../index.js';
import {blockPlan,rollBlock,chooseBlock,blockOutcome,type BlockPlan,type BlockFace} from './block.js';
import {kickoffBounce} from './kickoff-spatial.js';
import {planPush} from './push.js';
import type {KickEffect} from './kickoff.js';
import {passRange,historicalPassRange,passModifier,interceptionCandidates,interceptionThreshold,passThreshold,classifyPass,scatterPass,type PassRange,type RangeLimits} from './pass.js';
import {ballFlight,catchThreshold} from './ball.js';
import {validateSetup,movementCheck,agilitySuccess,type Weather} from './rules.js';

export type Status='reserve'|'standing'|'prone'|'stunned'|'ko'|'injured'|'ejected';
export type Action='move'|'block'|'blitz'|'pass'|'handoff'|'foul';
type Check='dodge'|'gfi'|'pickup'|'catch'|'blitz-gfi'|'pass'|'interception'|'leap'|'leap-gfi';
type Ball={kind:'loose';cell:number}|{kind:'held';player:number}|{kind:'airborne';cell:number}|{kind:'touchback'};
type Pending={player:number;check:Check;roll:number;destination:number;required:number};
export type Retry='skill'|'team'|'decline';
interface Dynamic {readonly id:number;readonly side:Side;readonly player:Player;cell:number|null;status:Status;spent:number;activated:boolean;dodgeUsed:boolean;leapUsed:boolean;stunnedThisTurn:boolean}
export interface Placement {readonly id:number;readonly cell:number}
export interface DriveOptions {readonly teams:readonly [Team,Team];readonly first:Side;readonly seed:number;readonly weather:Weather;readonly setup:readonly [readonly Placement[],readonly Placement[]];readonly ballCell:number;readonly reversed?:boolean;readonly rngState?:readonly number[];readonly unavailable?:readonly {id:number;status:'ko'|'injured'|'ejected'|'heat'}[];readonly rerolls?:readonly [number,number];readonly kickoff?:KickEffect;readonly bribes?:readonly [number,number];readonly kickoffPlacement?:readonly [readonly Placement[],readonly Placement[]];readonly kickoffLanding?:{receiver:Side;cell:number|null};readonly reviewSuccessfulRolls?:boolean;readonly bonusReceiver?:Side;readonly onBonusEnd?:()=>Side;readonly onTurnEnd?:(scorer:Side|null)=>Side|null;readonly observe?:(operation:string,state:unknown,eventCount:number)=>void}
const actions:readonly Action[]=['move','block','blitz','pass','handoff','foul'];
const other=(s:Side):Side=>s===0?1:0;

// Isolated normal-turn fixture. Kickoff, injury and ball-bounce resolution
// must be connected before this can be used for a complete match.
const projectionFork=Symbol('drive-projection-fork');
type ProjectionForkOptions={readonly token:typeof projectionFork;readonly source:Drive;readonly seed:number;readonly rng?:Rng;readonly clock?:TurnClock};

export class Drive {
  #observe:DriveOptions['observe'];
  #trajectory:{x:number;y:number;kind:'scatter'|'bounce'}|null=null;
  #board=new Board();
  #players=new Map<number,Dynamic>();
  #rng:Rng;
  #log=new Journal();
  #ball:Ball;
  #side:Side;
  #weather:Weather;
  #reversed:boolean;
  #active:{id:number;action:Action}|null=null;
  #used=new Set<Action>();
  #pending:Pending|null=null;
  #scorer:Side|null=null;
  #rerolls:[number,number]=[3,3];
  #teamUsed=false;
  #reviewSuccessfulRolls:boolean;
  #unresolvedBall:number|null=null;
  #ballSteps=0;
  #leapRemaining=0;
  #transferSide:Side|null=null;
  #passCompletion:number|null=null;
  #passing:{id:number;from:number;target:number;range:PassRange;zones:number;candidates:number[]}|null=null;
  #turnover=false;
  #closed=false;
  #bonusReceiver:Side|undefined;
  #onBonusEnd:(()=>Side)|undefined;
  #bonusEligible=new Set<number>();
  #landingReceiver:Side|undefined;
  #forcedTouchback=false;
  #blitzDone=false;
  #foulPending:number|null=null;
  #blitzContinuation:{target:number;plan:BlockPlan}|null=null;
  #blockPending:{target:number;plan:BlockPlan;faces:readonly BlockFace[];retried:boolean}|null=null;
  #bribes:[number,number]=[0,0];
  #onTurnEnd:((scorer:Side|null)=>Side|null)|undefined;
  constructor(o:DriveOptions|ProjectionForkOptions){
    if('token' in o&&o.token===projectionFork){
      const d=o.source;
      this.#observe=undefined;this.#onTurnEnd=o.clock?(scorer=>{o.clock!.finish(scorer??undefined);return o.clock!.active;}):undefined;this.#onBonusEnd=undefined;
      this.#side=d.#side;this.#weather=d.#weather;this.#reversed=d.#reversed;
      this.#reviewSuccessfulRolls=d.#reviewSuccessfulRolls;this.#rng=o.rng??Rng.fromSeed(o.seed,0);
      this.#ball={...d.#ball};this.#used=new Set(d.#used);this.#scorer=d.#scorer;
      this.#rerolls=[...d.#rerolls];this.#bribes=[...d.#bribes];this.#teamUsed=d.#teamUsed;
      this.#turnover=d.#turnover;this.#closed=d.#closed;this.#blitzDone=d.#blitzDone;
      for(const p of d.#players.values()){
        const copy:Dynamic={...p,player:structuredClone(p.player)};
        this.#players.set(copy.id,copy);
        if(copy.cell!==null)this.#board.set(copy.id,copy.side,copy.cell,copy.status==='standing');
      }
      this.assertConsistent();return;
    }
    if('token' in o)throw new Error('Invalid projection fork');
    this.#observe=o.observe;
    if(o.first!==0&&o.first!==1)throw new Error('Équipe invalide');
    this.#reviewSuccessfulRolls=o.reviewSuccessfulRolls??false;this.#side=o.first;this.#weather=o.weather;this.#reversed=o.reversed??false;this.#rng=o.rngState?new Rng(o.rngState):Rng.fromSeed(o.seed,0);this.#onTurnEnd=o.onTurnEnd;this.#bonusReceiver=o.bonusReceiver;this.#onBonusEnd=o.onBonusEnd;this.#forcedTouchback=o.kickoffLanding?.cell===null;if(o.bonusReceiver!==undefined&&(o.bonusReceiver===o.first||!o.onBonusEnd))throw new Error('Tour exceptionnel invalide');if(o.rerolls)this.#rerolls=[...o.rerolls];if(o.bribes)this.#bribes=[...o.bribes];
    this.#log.append('stat-contract',{individual:1});
    for(const side of [0,1] as const){
      const roster=instantiate(o.teams[side],side);
      if(roster.length>16)throw new Error('Effectif invalide');
      roster.forEach((player,i)=>{const id=side*16+i;this.#players.set(id,{id,side,player,cell:null,status:'reserve',spent:0,activated:false,dodgeUsed:false,leapUsed:false,stunnedThisTurn:false});});
      const excluded=(o.unavailable??[]).filter(p=>Math.floor(p.id/16)===side);
      for(const p of excluded){const d=this.#player(p.id);if(p.status!=='heat')d.status=p.status;}
      const setup=o.setup[side];
      if(setup.some(p=>excluded.some(q=>p.id===q.id)))throw new Error('Joueur indisponible');
      if(new Set(setup.map(p=>p.id)).size!==setup.length)throw new Error('Joueur dupliqué');
      validateSetup(this.#physical(side),roster.length-excluded.length,setup.map(p=>p.cell));
      for(const p of setup){const d=this.#player(p.id);if(d.side!==side)throw new Error('Joueur adverse');d.status='standing';d.cell=p.cell;this.#board.set(d.id,side,p.cell,true);this.#log.append('placement',{player:d.id,cell:p.cell});}
    }
    if(o.kickoffPlacement){const all=o.kickoffPlacement.flat();if(new Set(all.map(p=>p.cell)).size!==all.length)throw new Error('Collision engagement');for(const side of [0,1] as const){const old=o.setup[side],next=o.kickoffPlacement[side];if(next.length!==old.length||new Set(next.map(p=>p.id)).size!==old.length||next.some(p=>!old.some(q=>q.id===p.id)))throw new Error('Identités engagement modifiées');for(const p of next)coords(p.cell);}for(const p of this.#players.values())if(p.cell!==null)this.#board.remove(p.id);for(const side of [0,1] as const)for(const p of o.kickoffPlacement[side]){const q=this.#player(p.id);q.cell=p.cell;this.#board.set(q.id,q.side,p.cell,true);this.#log.append('kickoff-placement',{player:q.id,cell:p.cell});}}
    coords(o.ballCell);if(!o.kickoffLanding&&this.#board.occupant(o.ballCell)!==-1)throw new Error('Le scénario exige un ballon libre sur une case vide');
    this.#ball={kind:this.#bonusReceiver===undefined&&!o.kickoffLanding?'loose':'airborne',cell:o.ballCell};this.#log.append(this.#bonusReceiver===undefined&&!o.kickoffLanding?'ball-loose':'ball-airborne',{cell:o.ballCell});if(o.kickoff)this.#applyKickoff(o.kickoff);if(this.#bonusReceiver!==undefined){for(const p of this.#players.values())if(p.side===this.#side&&p.cell!==null&&['standing','prone'].includes(p.status)&&this.#board.zone(other(p.side),p.cell)===0)this.#bonusEligible.add(p.id);this.#log.append('bonus-start',{side:this.#side});}else if(!o.kickoffLanding)this.#log.append('turn-start',{side:this.#side,possessionObserved:true,possessionSide:this.#ball.kind==='held'?this.#player(this.#ball.player).side:null});
    if(o.kickoffLanding&&this.#bonusReceiver===undefined)this.#startLanding(o.kickoffLanding.receiver,o.kickoffLanding.cell);
    this.#trace('drive-ready');
  }
  // Only settled normal-turn boundaries are supported. No live RNG state,
  // journal history or external orchestration callbacks enter the fork.
  forkForProjection(seed:number,rng?:ScriptedProjectionRng,clock?:TurnClock):Drive{
    if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw new RangeError('Invalid projection seed');
    if(this.#closed||this.#scorer!==null||this.#active||this.#pending||this.#blockPending||this.#blitzContinuation||this.#foulPending!==null||this.#passing||this.#unresolvedBall!==null||this.#transferSide!==null||this.#passCompletion!==null||this.#leapRemaining!==0||this.#trajectory||this.landingActive||this.bonusActive||this.#ball.kind==='airborne'||this.#ball.kind==='touchback')throw new Error('Projection requires a settled normal-turn boundary');
    return new Drive({token:projectionFork,source:this,seed,...(rng===undefined?{}:{rng}),...(clock===undefined?{}:{clock})});
  }
  #applyKickoff(e:KickEffect):void{
    this.#log.append('kickoff-effect',{kind:e.kind});
    switch(e.kind){
      case 'bribe':for(const s of [0,1] as const)this.#bribes[s]+=e.amount[s];break;
      case 'extra-reroll':for(const s of [0,1] as const){this.#rerolls[s]+=e.amount[s];if(e.amount[s]>0)this.#log.append('reroll-stock-gain',{side:s,amount:e.amount[s],reason:'kickoff',stock:this.#rerolls[s]});}break;
      case 'weather':if(e.gust)throw new Error('Rafale à résoudre avant la reprise');this.#weather=e.weather;break;
      case 'invasion':for(const id of e.targets){const p=this.#player(id);if(p.cell===null)throw new Error('Victime hors terrain');p.status='stunned';p.stunnedThisTurn=false;this.#board.set(id,p.side,p.cell,false);this.#log.append('kickoff-stun',{player:id});this.#trace('injury-resolved');}break;
      case 'rock':for(const t of e.targets){const p=this.#player(t.id);if(p.cell===null)throw new Error('Victime hors terrain');const total=t.injury[0]+t.injury[1];p.status=total<=7?'stunned':total<=9?'ko':'injured';p.stunnedThisTurn=false;if(p.status==='stunned')this.#board.set(p.id,p.side,p.cell,false);else{this.#board.remove(p.id);p.cell=null;}this.#log.append('kickoff-injury',{player:p.id,total,status:p.status});this.#trace('injury-resolved');}break;
      default:throw new Error('Événement nécessitant une résolution avant la reprise');
    }
  }
  #trace(operation:string):void{if(this.#observe)this.#observe(operation,this.replayView(),this.#log.snapshot().length);}
  replayView(){return {trajectory:this.#trajectory?{...this.#trajectory}:null,view:this.tacticalView(),pending:this.pending,blockPending:this.blockPending,foulPending:this.foulPending,unresolvedBall:this.unresolvedBall,passing:this.#passing?{...this.#passing,candidates:[...this.#passing.candidates]}:null,transferSide:this.#transferSide,landingReceiver:this.#landingReceiver??null,bonusReceiver:this.#bonusReceiver??null,leapRemaining:this.#leapRemaining,rerolls:this.rerolls,bribes:this.bribes};}
  // Read-only public view; no RNG or hidden future outcomes exposed.
  tacticalView(){
    return Object.freeze({side:this.#side,attackX:this.#physical(this.#side)===0?25:0,weather:this.#weather,
      ball:this.ball,players:Object.freeze([...this.#players.values()].map(p=>Object.freeze({...p}))),
      activation:this.activation,used:Object.freeze([...this.#used]),blitzDone:this.#blitzDone,
      bonus:this.bonusActive,bonusEligible:Object.freeze([...this.#bonusEligible]),
      blocked:this.#closed||this.landingActive||this.#foulPending!==null||this.#blockPending!==null||this.#pending!==null||this.#passing!==null||this.#unresolvedBall!==null||this.#scorer!==null,
      turnover:this.#turnover,closed:this.#closed,landing:this.landingActive,scorer:this.#scorer,
      teamRerollAvailable:!this.landingActive&&!this.#teamUsed&&this.#rerolls[this.#side]>0});
  }
  get bribes():readonly [number,number]{return [...this.#bribes];}
  get weather():Weather{return this.#weather;}
  #physical(side:Side):Side{return this.#reversed?other(side):side;}
  #player(id:number):Dynamic{const p=this.#players.get(id);if(!p)throw new Error('Joueur inconnu');return p;}
  #ready():void{if(this.#closed)throw new Error('Drive fermé');if(this.landingActive)throw new Error('Retombée non résolue');if(this.#foulPending!==null||this.#blockPending||this.#pending||this.#passing||this.#unresolvedBall!==null)throw new Error('Résolution réglementaire en attente');if(this.#turnover)throw new Error('Turnover : terminer le tour');if(this.#scorer!==null)throw new Error('Drive terminé');}
  #acting():Dynamic{this.#ready();if(!this.#active)throw new Error('Aucune activation');return this.#player(this.#active.id);}
  get closed():boolean{return this.#closed;}
  checkpoint(){if(!this.#closed)throw new Error('Drive actif');return {rngState:this.#rng.state(),bribes:[...this.#bribes] as [number,number],weather:this.#weather,rerolls:[...this.#rerolls] as [number,number],players:[...this.#players.values()].map(p=>({...p}))};}
  get landingActive():boolean{return this.#landingReceiver!==undefined;}
  get bonusActive():boolean{return this.#bonusReceiver!==undefined;}
  get bonusEligible():readonly number[]{return this.bonusActive?[...this.#bonusEligible]:[];}
  get side():Side{return this.#side;}
  get rerolls():readonly [number,number]{return [...this.#rerolls];}
  get turnover():boolean{return this.#turnover;}
  get unresolvedBall():number|null{return this.#unresolvedBall;}
  get ball():Ball{return {...this.#ball};}
  get pending():Pending|null{return this.#pending?{...this.#pending}:null;}
  get scorer():Side|null{return this.#scorer;}
  get activation():Readonly<{id:number;action:Action}>|null{return this.#active?{...this.#active}:null;}
  player(id:number){const p=this.#player(id);return Object.freeze({...p});}
  occupant(c:number):number{return this.#board.occupant(c);}
  zone(side:Side,c:number):number{return this.#board.zone(side,c);}
  events(){return this.#log.snapshot();}
  teamRetryUnavailableReason(player:number):'no_stock'|'already_used'|'rule_forbidden'|null{
    const p=this.#player(player);
    if(this.landingActive||p.side!==this.#side)return 'rule_forbidden';
    if(this.#rerolls[p.side]<=0)return 'no_stock';
    if(this.#teamUsed)return 'already_used';
    return null;
  }
  recordAiRetryDecision(data:{player:number;check:string;decision:string;reason:string;stock:number;remaining:number;unactivated:number;chance:number;possession:boolean;bonus:boolean}):void{
    this.#log.append('ai-retry-decision',{...data,side:this.#side});
  }
  begin(id:number,action:Action):void{
    this.#ready();if(this.#active)throw new Error('Activation déjà ouverte');
    if(!actions.includes(action))throw new Error('Action inconnue');
    const p=this.#player(id);if(p.side!==this.#side||p.activated||p.cell===null||!['standing','prone'].includes(p.status))throw new Error('Joueur indisponible');
    if(this.bonusActive&&!this.#bonusEligible.has(id))throw new Error('Joueur initialement marqué ou indisponible');
    if(this.bonusActive&&(action==='pass'||action==='handoff'))throw new Error('Ballon encore en vol');
    if(action==='block'&&this.bonusActive&&p.cell!==null&&!neighbors(p.cell).some(at=>{const id=this.#board.occupant(at);return id!==-1&&this.#player(id).side!==p.side&&this.#player(id).status==='standing';}))throw new Error('Aucune cible de blocage');
    if(action==='block'&&p.status!=='standing')throw new Error('Blocage interdit à terre');
    if(action!=='move'&&action!=='block'&&this.#used.has(action))throw new Error('Action collective consommée');
    if(action!=='move'&&action!=='block')this.#used.add(action);
    this.#blitzDone=false;p.activated=true;p.spent=0;this.#active={id,action};this.#log.append('action-start',{player:id,action});
  }
  stand():void{
    const p=this.#acting();if(p.status!=='prone'||p.spent!==0||p.cell===null||this.#active!.action==='block')throw new Error('Redressement interdit');
    if(p.player.profile.ma<3)throw new Error('Redressement à 4+ hors profils initiaux');
    p.status='standing';p.spent=3;this.#board.set(p.id,p.side,p.cell,true);this.#log.append('stand',{player:p.id,spent:3});
  }
  #roll(p:Dynamic,check:Check,required:number,destination:number):boolean{
    const roll=this.#rng.die(6);this.#log.append('dice-roll',{player:p.id,check,roll,required});
    if(roll>=required&&!this.#reviewSuccessfulRolls)return true;
    this.#pending={player:p.id,check,roll,destination,required};
    if(roll>=required&&this.retryOptions().length===1){this.#pending=null;return true;}
    this.#log.append('resolution-pending',{player:p.id,check,destination});this.#trace('check-pending');return false;
  }
  step(destination:number):void{
    const p=this.#acting();if(p.cell===null||p.status!=='standing'||this.#active!.action==='block')throw new Error('Déplacement interdit');
    if(!neighbors(p.cell).includes(destination)||this.#board.occupant(destination)!==-1)throw new Error('Destination interdite');
    const [x]=coords(p.cell);if(this.#ball.kind==='held'&&this.#ball.player===p.id&&x===(this.#physical(p.side)===0?25:0))throw new Error('Le porteur doit marquer');
    const from=p.cell,enemy=other(p.side),profile=p.player.profile;
    const checks=movementCheck(profile.ag,this.#board.zone(enemy,from),this.#board.zone(enemy,destination),p.spent,profile.ma,profile.skills.includes(SKILLS.Sprint),this.#weather);
    if(checks.dodge!==null&&!this.#roll(p,'dodge',checks.dodge,destination))return;
    this.#afterDodge(p,destination,checks.gfi);
  }
  #afterDodge(p:Dynamic,destination:number,gfi:number|null):void{
    if(gfi!==null&&!this.#roll(p,'gfi',gfi,destination))return;
    this.#commitStep(p,destination);
  }
  leap(destination:number):void{
    const p=this.#acting(),profile=p.player.profile;
    if(p.cell===null||p.status!=='standing'||this.#active!.action==='block'||!profile.skills.includes(SKILLS.Leap)||p.leapUsed)throw new Error('Saut interdit');
    const [x,y]=coords(p.cell),[a,b]=coords(destination),distance=Math.max(Math.abs(a-x),Math.abs(b-y));
    if(distance<1||distance>2||this.#board.occupant(destination)!==-1||p.spent+2>profile.ma+(profile.skills.includes(SKILLS.Sprint)?3:2))throw new Error('Destination de saut interdite');
    if(this.#ball.kind==='held'&&this.#ball.player===p.id&&x===(this.#physical(p.side)===0?25:0))throw new Error('Le porteur doit marquer');
    p.leapUsed=true;this.#leapRemaining=2;this.#log.append('leap-start',{player:p.id,from:p.cell,to:destination});
    this.#continueLeap(p,destination);
  }
  #continueLeap(p:Dynamic,destination:number):void{
    while(this.#leapRemaining>0){
      if(p.spent>=p.player.profile.ma&&!this.#roll(p,'leap-gfi',this.#weather==='blizzard'?3:2,destination))return;
      p.spent++;this.#leapRemaining--;
    }
    const required=Math.max(2,Math.min(6,7-p.player.profile.ag));
    if(this.#roll(p,'leap',required,destination))this.#commitStep(p,destination,0);
  }
  #commitStep(p:Dynamic,destination:number,cost=1):void{
    const from=p.cell!;
    this.#board.set(p.id,p.side,destination,true);p.cell=destination;p.spent+=cost;
    this.#log.append('move',{player:p.id,from,to:destination,spent:p.spent});this.#trace('move-committed');
    if(!this.bonusActive&&this.#ball.kind==='loose'&&this.#ball.cell===destination){
      const mod=1-this.#board.zone(other(p.side),destination)-(this.#weather==='rain'?1:0);
      let required=2;while(required<6&&!agilitySuccess(p.player.profile.ag,required,mod))required++;
      if(!this.#roll(p,'pickup',required,destination))return;
      this.#pickup(p,destination);
    }
    this.#touchdown();
  }
  #pickup(p:Dynamic,destination:number):void{
    this.#ball={kind:'held',player:p.id};this.#log.append('pickup',{player:p.id,cell:destination});this.#trace('ball-picked-up');
  }
  #touchdown():void{
    if(this.bonusActive||this.landingActive||this.#passing||this.#transferSide!==null||this.#pending||this.#scorer!==null)return;
    if(this.#ball.kind!=='held')return;
    const p=this.#player(this.#ball.player);
    if(p.side===this.#side&&(this.#active!==null||this.#foulPending!==null))return;
    if(p.cell!==null&&p.status==='standing'&&coords(p.cell)[0]===(this.#physical(p.side)===0?25:0)){
      this.#scorer=p.side;this.#active=null;this.#log.append('touchdown',{side:p.side,player:p.id});if(this.#onTurnEnd){this.#onTurnEnd(p.side);this.#closed=true;}this.#trace('score-committed');
    }
  }
  retryOptions():readonly Retry[]{
    if(!this.#pending)return [];
    const q=this.#pending,p=this.#player(q.player),options:Retry[]=['decline'];
    if(q.roll<q.required&&(((q.check==='catch'||q.check==='interception')&&p.player.profile.skills.includes(SKILLS.Catch))||(q.check==='pass'&&p.player.profile.skills.includes(SKILLS.Pass))||(q.check==='dodge'&&p.player.profile.skills.includes(SKILLS.Dodge)&&!p.dodgeUsed)||(q.check==='pickup'&&p.player.profile.skills.includes(SKILLS.SureHands))))options.push('skill');
    if(!this.landingActive&&!this.#teamUsed&&this.#rerolls[p.side]>0&&p.side===this.#side)options.push('team');
    return options;
  }
  resolveFailure(choice:Retry):void{
    const q=this.#pending;
    if(!q||!this.retryOptions().includes(choice))throw new Error('Relance interdite');
    const p=this.#player(q.player);this.#pending=null;
    if(choice==='team'){this.#rerolls[p.side]--;this.#teamUsed=true;}
    if(choice==='skill'&&q.check==='dodge')p.dodgeUsed=true;
    let roll=q.roll;
    if(choice!=='decline'){
      roll=this.#rng.die(6);
      this.#log.append('dice-reroll',{player:p.id,check:q.check,source:choice,roll,required:q.required});this.#trace('dice-rerolled');
    }else {this.#log.append('dice-accepted',{player:p.id,check:q.check,roll});this.#trace('dice-accepted');}
    if(q.check==='pass'){this.#completePass(roll);return;}
    if(q.check==='interception'){if(roll>=q.required){this.#passing=null;this.#log.append('interception-success',{player:p.id});this.#caught(p,q.destination);}else this.#throwPass();return;}
      if(roll>=q.required){
        if(q.check==='catch'){this.#caught(p,q.destination);return;}
        if(q.check==='pickup'){this.#pickup(p,q.destination);this.#touchdown();}
        else if(q.check==='blitz-gfi'){this.#completeBlitzCost(p);}
        else if(q.check==='gfi')this.#commitStep(p,q.destination);
        else if(q.check==='leap')this.#commitStep(p,q.destination,0);
        else if(q.check==='leap-gfi'){p.spent++;this.#leapRemaining--;this.#continueLeap(p,q.destination);}
        else this.#afterDodge(p,q.destination,p.spent>=p.player.profile.ma?(this.#weather==='blizzard'?3:2):null);
        return;
      }
    this.#log.append('check-failed',{player:p.id,check:q.check});
    if(q.check==='catch'){if(this.landingActive)this.#kickBounce(q.destination);else this.#bounce(q.destination);return;}
    this.#blitzContinuation=null;this.#active=null;this.#turnover=true;
    if(q.check==='pickup'){this.#bounce(q.destination);}
    else {
      const from=p.cell!;
      p.cell=q.destination;if(q.check!=='leap')p.spent++;this.#leapRemaining=0;p.status='prone';
      this.#board.set(p.id,p.side,q.destination,false);
      this.#log.append('knockdown',{player:p.id,from,to:q.destination,cause:q.check});this.#trace('knockdown');
      const armor1=this.#rng.die(6),armor2=this.#rng.die(6),armor=armor1+armor2;
      this.#log.append('armor',{player:p.id,die1:armor1,die2:armor2,total:armor});
      if(armor>p.player.profile.av){
        const injury1=this.#rng.die(6),injury2=this.#rng.die(6),injury=injury1+injury2;
        p.status=injury<=7?'stunned':injury<=9?'ko':'injured';
        p.stunnedThisTurn=p.status==='stunned';
        this.#log.append('injury',{player:p.id,die1:injury1,die2:injury2,total:injury,status:p.status});
        if(p.status==='ko'||p.status==='injured'){this.#board.remove(p.id);p.cell=null;}
        this.#trace('injury-resolved');
      }
      if(this.#ball.kind==='held'&&this.#ball.player===p.id){this.#ball={kind:'loose',cell:q.destination};this.#trace('ball-released');this.#bounce(q.destination);}
      else if(!this.bonusActive&&this.#ball.kind==='loose'&&this.#ball.cell===q.destination)this.#bounce(q.destination);
    }
    this.#log.append('turnover',{side:this.#side,cause:q.check});if(!this.#pending&&this.#unresolvedBall===null){this.#touchdown();this.#finishBonusOnTurnover();}
  }
  #finishTransfer():void{
    if(this.#transferSide===null)return;
    const side=this.#transferSide;this.#transferSide=null;
    if(this.#ball.kind!=='held'||this.#player(this.#ball.player).side!==side){if(!this.#turnover)this.#log.append('turnover',{side,cause:'transfer'});this.#turnover=true;}
  }
  #caught(p:Dynamic,dest:number):void{
    this.#ball={kind:'held',player:p.id};this.#log.append('catch',{player:p.id,cell:dest});this.#trace('ball-caught');
    const passer=this.#passCompletion;this.#passCompletion=null;
    if(passer!==null&&this.#player(passer).side===p.side)this.#log.append('pass-completed',{player:passer,receiver:p.id,cell:dest});
    this.#ballSteps=0;this.#finishTransfer();if(this.landingActive)this.#resumeAfterLanding();else this.#touchdown();
  }
  #bounce(origin:number,exit?:readonly [number,number]):void{
    this.#passCompletion=null;
    let start=origin;
    while(true){
      if(++this.#ballSteps>1024)throw new Error('Résolution du ballon non terminée : scénario invalide');
      const flight=ballFlight(start,this.#rng,exit,this.#observe?(x,y)=>{this.#trajectory={x,y,kind:'bounce'};this.#trace('ball-flight-step');}:undefined);this.#trajectory=null;exit=undefined;
      for(const e of flight.events)this.#log.append(e.type,e.data);
      if(flight.kind==='corner'){this.#ball={kind:'loose',cell:flight.cell};this.#unresolvedBall=flight.cell;return;}
      const dest=flight.cell;
      this.#ball={kind:'loose',cell:dest};this.#trace('ball-landed');
      const id=this.#board.occupant(dest);
      if(id===-1){if(flight.events.some(e=>e.type==='throw-in')){start=dest;continue;}this.#ballSteps=0;this.#finishTransfer();return;}
      const p=this.#player(id);
      if(p.status!=='standing'){start=dest;continue;}
      const required=catchThreshold(p.player.profile.ag,this.#board.zone(other(p.side),dest),this.#weather);
      if(!this.#roll(p,'catch',required,dest))return;
      this.#caught(p,dest);return;
    }
  }
  #transferActor(action:Action):Dynamic{
    const p=this.#acting();if(this.#active!.action!==action||p.status!=='standing'||p.cell===null||this.#ball.kind!=='held'||this.#ball.player!==p.id)throw new Error('Transfert illégal');
    if(coords(p.cell)[0]===(this.#physical(p.side)===0?25:0))throw new Error('Le porteur doit marquer');return p;
  }
  #openTransfer(p:Dynamic):void{this.#transferSide=p.side;this.#active=null;this.#log.append('action-end',{player:p.id});}
  #transferLanding(at:number,accurate:boolean):void{
    this.#ball={kind:'loose',cell:at};this.#trace('transfer-landed');const id=this.#board.occupant(at);
    if(id===-1||this.#player(id).status!=='standing'){this.#bounce(at);return;}
    const p=this.#player(id),required=catchThreshold(p.player.profile.ag,this.#board.zone(other(p.side),at),this.#weather,accurate);
    if(this.#roll(p,'catch',required,at))this.#caught(p,at);
  }
  handoff(id:number):void{
    const p=this.#transferActor('handoff'),q=this.#player(id);
    if(q.cell===null||!neighbors(p.cell!).includes(q.cell))throw new Error('Transmission non adjacente');
    this.#log.append('handoff',{player:p.id,target:id});this.#openTransfer(p);this.#transferLanding(q.cell,true);
  }
  get interceptionOptions():readonly number[]{return this.#passing&&!this.#pending?[...this.#passing.candidates]:[];}
  declarePass(target:number,limits:RangeLimits|'historical-chart-v1',width:number):void{
    const p=this.#transferActor('pass'),from=p.cell!,range=limits==='historical-chart-v1'?historicalPassRange(from,target):passRange(from,target,limits);
    if(range===null)throw new Error('Passe hors portée');
    const zones=this.#board.zone(other(p.side),from);passModifier(range,zones,this.#weather);
    const candidates=interceptionCandidates(from,target,p.side,[...this.#players.values()].map(q=>({id:q.id,side:q.side,cell:q.cell,tackle:q.status==='standing'})),width);
    this.#passing={id:p.id,from,target,range,zones,candidates};this.#openTransfer(p);
    this.#log.append('pass-declared',{player:p.id,target,range,candidates:candidates.join(',')});this.#trace('pass-declared');
    if(!candidates.length)this.#throwPass();
  }
  chooseInterception(side:Side,id:number|null):void{
    const c=this.#passing;if(!c||this.#pending||!c.candidates.length||side!==other(this.#player(c.id).side)||(id!==null&&!c.candidates.includes(id)))throw new Error('Interception illégale');
    c.candidates=[];
    this.#log.append('interception-choice',{side,player:id});
    if(id===null){this.#throwPass();return;}
    const p=this.#player(id),at=p.cell!,required=interceptionThreshold(p.player.profile.ag,this.#board.zone(other(p.side),at),this.#weather);
    if(this.#roll(p,'interception',required,at)){this.#passing=null;this.#log.append('interception-success',{player:p.id});this.#caught(p,at);}
  }
  pass(target:number,limits:RangeLimits|'historical-chart-v1',width:number,interceptor?:number):void{
    // Convenience entry point for legacy fixtures; separate decisions are available.
    const p=this.#transferActor('pass');
    if(interceptor!==undefined&&!interceptionCandidates(p.cell!,target,p.side,[...this.#players.values()].map(q=>({id:q.id,side:q.side,cell:q.cell,tackle:q.status==='standing'})),width).includes(interceptor))throw new Error('Intercepteur illégal');
    this.declarePass(target,limits,width);if(this.interceptionOptions.length)this.chooseInterception(other(p.side),interceptor??null);
  }
  #throwPass():void{
    const c=this.#passing!,p=this.#player(c.id),required=passThreshold(p.player.profile.ag,c.range,c.zones,this.#weather);
    const roll=this.#rng.die(6);
    this.#log.append('dice-roll',{player:p.id,check:'pass',roll,required});
    if(roll>=required&&!this.#reviewSuccessfulRolls){this.#completePass(roll);return;}
    this.#pending={player:p.id,check:'pass',roll,destination:c.target,required};this.#trace('pass-pending');
    if(this.retryOptions().length===1){this.#pending=null;this.#completePass(roll);}
  }
  #completePass(roll:number):void{
    const c=this.#passing!,p=this.#player(c.id);this.#passing=null;
    const {from,target,range,zones}=c,result=classifyPass(p.player.profile.ag,roll,range,zones,this.#weather);
    this.#log.append('pass-roll',{player:p.id,roll,result});
    if(result==='fumble'){this.#turnover=true;this.#log.append('turnover',{side:p.side,cause:'fumble'});this.#ball={kind:'loose',cell:from};this.#trace('ball-released');this.#bounce(from);return;}
    if(result==='accurate'){this.#passCompletion=c.id;this.#transferLanding(target,true);return;}
    const steps=scatterPass(target,this.#rng);for(const step of steps){this.#log.append('pass-scatter',{...step});this.#trajectory={x:step.x,y:step.y,kind:'scatter'};this.#trace('pass-scatter-step');}this.#trajectory=null;
    const last=steps[steps.length-1]!;
    if(last.to===null){const [x,y]=coords(last.from);this.#ball={kind:'loose',cell:last.from};this.#bounce(last.from,[last.x-x,last.y-y]);}else this.#transferLanding(last.to,false);
  }
  get blockPending(){const b=this.#blockPending;return b?{target:b.target,plan:{...b.plan,offensive:[...b.plan.offensive],defensive:[...b.plan.defensive]},faces:[...b.faces],retried:b.retried}:null;}
  startBlock(target:number,offensive?:readonly number[],defensive?:readonly number[]):void{
    const a=this.#acting();const blitz=this.#active!.action==='blitz';if(this.#active!.action!=='block'&&!blitz)throw new Error('Action de blocage requise');if(blitz&&this.#blitzDone)throw new Error('Blocage du Blitz déjà consommé');
    const players=[...this.#players.values()].map(p=>({id:p.id,side:p.side,cell:p.cell,standing:p.status==='standing',tackle:p.status==='standing',strength:p.player.profile.st,skills:p.player.profile.skills}));
    const plan=blockPlan(players,a.id,target,offensive,defensive);
    if(blitz){
      const profile=a.player.profile;
      const check=movementCheck(profile.ag,0,0,a.spent,profile.ma,profile.skills.includes(SKILLS.Sprint),this.#weather);
      this.#blitzContinuation={target,plan};
      if(check.gfi!==null&&!this.#roll(a,'blitz-gfi',check.gfi,a.cell!))return;
      this.#completeBlitzCost(a);return;
    }
    this.#openBlock(a,target,plan);
  }
  #completeBlitzCost(a:Dynamic):void{
    const c=this.#blitzContinuation;if(!c)throw new Error('Blitz sans continuation');
    this.#blitzContinuation=null;this.#blitzDone=true;a.spent++;
    this.#log.append('blitz-cost',{player:a.id,spent:a.spent});this.#openBlock(a,c.target,c.plan);
  }
  #openBlock(a:Dynamic,target:number,plan:BlockPlan):void{
    const faces=rollBlock(plan,this.#rng);this.#blockPending={target,plan,faces,retried:false};
    this.#log.append('block-roll',{attacker:a.id,defender:target,dice:faces.join(','),chooser:plan.chooser});this.#trace('block-pending');
  }
  rerollBlock():void{
    const b=this.#blockPending;if(!b||b.retried||this.landingActive||this.#teamUsed||this.#rerolls[this.#side]===0)throw new Error('Relance interdite');
    this.#rerolls[this.#side]--;this.#teamUsed=true;b.retried=true;b.faces=rollBlock(b.plan,this.#rng);
    this.#log.append('block-reroll',{player:this.#active!.id,dice:b.faces.join(',')});this.#trace('block-rerolled');
  }
  resolveBlock(side:Side,index:number,choices:readonly number[]=[],follow=false,use:{attackerBlock?:boolean;defenderBlock?:boolean;defenderDodge?:boolean}={}):void{
    const b=this.#blockPending;if(!b||!this.#active)throw new Error('Aucun blocage');
    const a=this.#player(this.#active.id),target=this.#player(b.target);
    const face=chooseBlock(b.plan,b.faces,side,index);
    const result=blockOutcome(face,a.player.profile.skills,target.player.profile.skills,use);
    const players=[...this.#players.values()].flatMap(p=>p.cell===null?[]:[{id:p.id,side:p.side,cell:p.cell,standing:p.status==='standing'}]);
    const plan=result.push?planPush(players,a.id,target.id,choices,follow,!this.bonusActive&&this.#ball.kind==='loose'?this.#ball.cell:null,this.#ball.kind==='held'?this.#ball.player:null):null;
    if(!plan&&(choices.length||follow))throw new Error('Poussée non autorisée');
    let crowdExit:readonly [number,number]|undefined;
    let dropped:number|null=plan?.bounce[0]??null;
    let carrierLost=false;
    this.#blockPending=null;this.#log.append('block-selected',{attacker:a.id,defender:target.id,face});
    if(plan){
      for(const step of plan.steps){
        const p=this.#player(step.id);
        if(step.to===null){if(this.#ball.kind==='held'&&this.#ball.player===p.id){const [x,y]=coords(step.from);crowdExit=[step.exit!.x-x,step.exit!.y-y];dropped=step.from;carrierLost=p.side===this.#side;this.#ball={kind:'loose',cell:step.from};}this.#board.remove(p.id);p.cell=null;const die1=this.#rng.die(6),die2=this.#rng.die(6),total=die1+die2;p.status=total<=7?'reserve':total<=9?'ko':'injured';this.#log.append('crowd-injury',{player:p.id,die1,die2,total,status:p.status});this.#trace('injury-resolved');}
        else {p.cell=step.to;this.#board.set(p.id,p.side,step.to,p.status==='standing');this.#log.append('push',{player:p.id,from:step.from,to:step.to});this.#trace('push-committed');}
      }
      if(plan.follow){a.cell=plan.follow.to!;this.#board.set(a.id,a.side,a.cell,true);this.#log.append('follow',{player:a.id,to:a.cell});}
    }
    for(const p of [a,target])if((p===a?result.attackerDown:result.defenderDown)&&p.cell!==null){
      const at=p.cell;p.status='prone';this.#board.set(p.id,p.side,at,false);this.#log.append('knockdown',{player:p.id,from:at,to:at,cause:'block'});this.#trace('knockdown');
      const armor1=this.#rng.die(6),armor2=this.#rng.die(6),armor=armor1+armor2;this.#log.append('armor',{player:p.id,die1:armor1,die2:armor2,total:armor});
      if(armor>p.player.profile.av){const injury1=this.#rng.die(6),injury2=this.#rng.die(6),injury=injury1+injury2;p.status=injury<=7?'stunned':injury<=9?'ko':'injured';p.stunnedThisTurn=p.status==='stunned'&&p.side===this.#side;if(p.status==='ko'||p.status==='injured'){this.#board.remove(p.id);p.cell=null;}this.#log.append('injury',{player:p.id,die1:injury1,die2:injury2,total:injury,status:p.status});this.#trace('injury-resolved');if(p.status==='injured')this.#log.append('casualty-awarded',{player:p===a?target.id:a.id,victim:p.id,source:'block'});}
      if(this.#ball.kind==='held'&&this.#ball.player===p.id){this.#ball={kind:'loose',cell:at};this.#trace('ball-released');dropped=at;}
    }
    const turnover=result.turnover||carrierLost;
    const continues=this.#active.action==='blitz'&&!turnover;
    if(!continues){this.#active=null;this.#log.append('action-end',{player:a.id});}
    this.#turnover=turnover;
    if(dropped!==null)this.#bounce(dropped,crowdExit);else this.#touchdown();
    if(turnover)this.#log.append('turnover',{side:this.#side,cause:'block'});
    this.#finishBonusOnTurnover();
  }
  get foulPending():number|null{return this.#foulPending;}
  foul(target:number):void{
    const a=this.#acting(),b=this.#player(target);
    if(this.#active!.action!=='foul'||a.status!=='standing'||a.cell===null||b.cell===null||a.side===b.side||!['prone','stunned'].includes(b.status)||!neighbors(a.cell).includes(b.cell))throw new Error('Agression illégale');
    const assists=(side:Side,at:number,exclude:number)=>[...this.#players.values()].filter(p=>p.side===side&&p.id!==exclude&&p.status==='standing'&&p.cell!==null&&neighbors(at).includes(p.cell)&&this.#board.zone(other(side),p.cell)===0).length;
    const offensive=assists(a.side,b.cell,a.id),defensive=assists(b.side,a.cell,b.id);
    const x=this.#rng.die(6),y=this.#rng.die(6),total=x+y+offensive-defensive;
    this.#log.append('foul-armor',{attacker:a.id,target,die1:x,die2:y,offensive,defensive,total});
    let caught=x===y;
    if(total>b.player.profile.av){
      const i=this.#rng.die(6),j=this.#rng.die(6),injury=i+j;
      caught=caught||i===j;b.status=injury<=7?'stunned':injury<=9?'ko':'injured';b.stunnedThisTurn=false;
      if(b.status!=='stunned'){this.#board.remove(b.id);b.cell=null;}
      this.#log.append('foul-injury',{player:b.id,die1:i,die2:j,total:injury,status:b.status});this.#trace('injury-resolved');
    }
    this.#active=null;this.#log.append('action-end',{player:a.id});
    if(caught){this.#foulPending=a.id;this.#log.append('foul-detected',{player:a.id});}else this.#touchdown();
  }
  resolveEjection(useBribe:boolean):void{
    const id=this.#foulPending;if(id===null)throw new Error('Aucune expulsion en attente');
    const p=this.#player(id);
    if(useBribe&&this.#bribes[p.side]===0)throw new Error('Aucun pot-de-vin');
    if(useBribe){this.#bribes[p.side]--;const roll=this.#rng.die(6);this.#log.append('bribe-roll',{player:id,roll});this.#trace('bribe-rolled');if(roll>=2){this.#foulPending=null;this.#touchdown();return;}}
    this.#foulPending=null;const at=p.cell!;this.#board.remove(id);p.cell=null;p.status='ejected';this.#turnover=true;
    this.#log.append('ejection',{player:id});this.#trace('ejection-resolved');if(this.#ball.kind==='held'&&this.#ball.player===id){this.#ball={kind:'loose',cell:at};this.#trace('ball-released');this.#bounce(at);}
    this.#log.append('turnover',{side:this.#side,cause:'foul'});this.#touchdown();this.#finishBonusOnTurnover();
  }
  finishAction():void{
    const p=this.#acting();
    // These declarations are tracked, but their effects are not implemented.
    if(this.#active!.action!=='move'&&this.#active!.action!=='blitz'&&this.#active!.action!=='foul')throw new Error('Résolution de cette action non implémentée');
    this.#log.append('action-end',{player:p.id});this.#active=null;
    this.#touchdown();
  }
  endTurn():void{
    if(this.#closed||this.landingActive||this.#foulPending!==null||this.#blockPending||this.#pending||this.#passing||this.#unresolvedBall!==null||this.#scorer!==null)throw new Error('Résolution réglementaire en attente ou drive terminé');if(this.#active)throw new Error('Activation encore ouverte');
    if(this.bonusActive){this.#finishBonus();return;}
    for(const p of this.#players.values())if(p.side===this.#side&&p.status==='stunned'){if(!p.stunnedThisTurn){p.status='prone';this.#log.append('recover-stun',{player:p.id});}p.stunnedThisTurn=false;}
    this.#turnover=false;this.#teamUsed=false;
    this.#log.append('turn-end',{side:this.#side});const next=this.#onTurnEnd?this.#onTurnEnd(null):other(this.#side);if(next===null){this.#closed=true;this.#trace('drive-closed');return;}this.#side=next;this.#used.clear();
    for(const p of this.#players.values())if(p.side===this.#side){p.activated=false;p.spent=0;p.dodgeUsed=false;p.leapUsed=false;}
    this.#log.append('turn-start',{side:this.#side,possessionObserved:true,possessionSide:this.#ball.kind==='held'?this.#player(this.#ball.player).side:null});this.#trace('turn-clock-committed');
  }
  #finishBonusOnTurnover():void{
    if(this.bonusActive&&this.#turnover&&!this.#active&&!this.#pending&&!this.#blockPending&&this.#foulPending===null&&this.#unresolvedBall===null)this.#finishBonus();
  }
  #finishBonus():void{
    const receiver=this.#bonusReceiver!;
    this.#log.append('bonus-end',{side:this.#side,turnover:this.#turnover});
    this.#bonusReceiver=undefined;this.#bonusEligible.clear();this.#turnover=false;this.#teamUsed=false;this.#used.clear();
    for(const p of this.#players.values()){p.activated=false;p.spent=0;p.dodgeUsed=false;p.leapUsed=false;p.stunnedThisTurn=false;}
    if(this.#ball.kind!=='airborne')throw new Error('Ballon en vol attendu');
    this.#startLanding(receiver,this.#forcedTouchback?null:this.#ball.cell);
  }
  #startLanding(receiver:Side,at:number|null):void{
    this.#landingReceiver=receiver;
    if(at===null){this.#touchback();return;}
    this.#ball={kind:'loose',cell:at};
    this.#log.append('kickoff-land',{cell:at});this.#trace('kickoff-landed');
    if(!this.#inReceivingHalf(at)){this.#touchback();return;}
    const id=this.#board.occupant(at);
    if(id!==-1&&this.#player(id).status==='standing')this.#kickCatch(this.#player(id),at);
    else this.#kickBounce(at);
  }
  #inReceivingHalf(at:number):boolean{return (coords(at)[0]<13)===(this.#physical(this.#landingReceiver!)===0);}
  #kickCatch(p:Dynamic,at:number):void{
    const required=catchThreshold(p.player.profile.ag,this.#board.zone(other(p.side),at),this.#weather);
    if(this.#roll(p,'catch',required,at))this.#caught(p,at);
  }
  #kickBounce(at:number):void{
    for(let i=0;i<1024;i++){
      let direction=-1;
      const dest=kickoffBounce(this.#physical(this.#landingReceiver!),at,{uniform:n=>{direction=this.#rng.uniform(n);return direction;},die:n=>this.#rng.die(n)});
      this.#log.append('kickoff-bounce',{from:at,to:dest,direction});
      if(dest===null){this.#touchback();return;}
      this.#ball={kind:'loose',cell:dest};this.#trace('ball-landed');
      const id=this.#board.occupant(dest);
      if(id===-1){this.#resumeAfterLanding();return;}
      const p=this.#player(id);
      if(p.status==='standing'){
        const required=catchThreshold(p.player.profile.ag,this.#board.zone(other(p.side),dest),this.#weather);
        if(this.#roll(p,'catch',required,dest))this.#caught(p,dest);
        return;
      }
      at=dest;
    }
    throw new Error('Retombée non terminée');
  }
  #touchback():void{
    const receiver=this.#landingReceiver!;
    this.#ball={kind:'touchback'};this.#log.append('touchback-pending',{receiver});this.#trace('touchback-pending');
    if(this.touchbackOptions().length)return;
    // No on-pitch recipient: place a loose ball in the receiving half, preferring its centre.
    const physical=this.#physical(receiver),xs=physical===0?6:19;
    const candidates=Array.from({length:195},(_,i)=>cell((physical===0?0:13)+i%13,Math.floor(i/13))).sort((a,b)=>{const [ax,ay]=coords(a),[bx,by]=coords(b);return Math.abs(ax-xs)+Math.abs(ay-7)-Math.abs(bx-xs)-Math.abs(by-7)||a-b;});
    const at=candidates.find(c=>this.#board.occupant(c)===-1);
    if(at===undefined)throw new Error('Aucune case libre pour le touchback');
    this.#ball={kind:'loose',cell:at};this.#log.append('touchback-empty-convention',{receiver,cell:at});this.#resumeAfterLanding();
  }
  touchbackOptions():readonly number[]{return this.#ball.kind==='touchback'?[...this.#players.values()].filter(p=>p.side===this.#landingReceiver&&p.cell!==null).map(p=>p.id):[];}
  awardTouchback(id:number):void{
    if(!this.touchbackOptions().includes(id))throw new Error('Bénéficiaire du touchback illégal');
    const p=this.#player(id);this.#log.append('touchback',{player:id});
    if(p.status!=='standing'){this.#ball={kind:'loose',cell:p.cell!};this.#log.append('touchback-prone-convention',{player:id});this.#kickBounce(p.cell!);return;}
    this.#ball={kind:'held',player:id};this.#trace('touchback-awarded');this.#resumeAfterLanding();
  }
  #resumeAfterLanding():void{
    const receiver=this.#landingReceiver!;
    this.#landingReceiver=undefined;
    this.#side=this.#onBonusEnd!();this.#onBonusEnd=undefined;
    this.#log.append('bonus-resume',{receiver,active:this.#side});
    this.#log.append('turn-start',{side:this.#side,possessionObserved:true,possessionSide:this.#ball.kind==='held'?this.#player(this.#ball.player).side:null});this.#trace('turn-clock-committed');
    this.#touchdown();
  }
  assertConsistent():void{
    this.#board.assertConsistent();
    for(const p of this.#players.values())if(p.cell!==null&&this.#board.occupant(p.cell)!==p.id)throw new Error('Position incohérente');
    if(this.#ball.kind==='held'){const p=this.#player(this.#ball.player);if(p.cell===null||p.status!=='standing')throw new Error('Porteur incohérent');}
  }
}
