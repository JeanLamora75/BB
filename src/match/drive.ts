import {Board,coords,neighbors,instantiate,Journal,Rng,SKILLS,type Team,type Side,type Player} from '../index.js';
import {validateSetup,movementCheck,agilitySuccess,type Weather} from './rules.js';

export type Status='reserve'|'standing'|'prone'|'stunned'|'ko'|'injured'|'ejected';
export type Action='move'|'block'|'blitz'|'pass'|'handoff'|'foul';
type Check='dodge'|'gfi'|'pickup';
type Ball={kind:'loose';cell:number}|{kind:'held';player:number};
type Pending={player:number;check:Check;roll:number;destination:number;required:number};
interface Dynamic {readonly id:number;readonly side:Side;readonly player:Player;cell:number|null;status:Status;spent:number;activated:boolean}
export interface Placement {readonly id:number;readonly cell:number}
export interface DriveOptions {readonly teams:readonly [Team,Team];readonly first:Side;readonly seed:number;readonly weather:Weather;readonly setup:readonly [readonly Placement[],readonly Placement[]];readonly ballCell:number;readonly reversed?:boolean}
const actions:readonly Action[]=['move','block','blitz','pass','handoff','foul'];
const other=(s:Side):Side=>s===0?1:0;

// Isolated normal-turn fixture. Kickoff, injury and ball-bounce resolution
// must be connected before this can be used for a complete match.
export class Drive {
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
  constructor(o:DriveOptions){
    if(o.first!==0&&o.first!==1)throw new Error('Équipe invalide');
    this.#side=o.first;this.#weather=o.weather;this.#reversed=o.reversed??false;this.#rng=Rng.fromSeed(o.seed,0);
    for(const side of [0,1] as const){
      const roster=instantiate(o.teams[side],side);
      if(roster.length>16)throw new Error('Effectif invalide');
      roster.forEach((player,i)=>{const id=side*16+i;this.#players.set(id,{id,side,player,cell:null,status:'reserve',spent:0,activated:false});});
      const setup=o.setup[side];
      if(new Set(setup.map(p=>p.id)).size!==setup.length)throw new Error('Joueur dupliqué');
      validateSetup(this.#physical(side),roster.length,setup.map(p=>p.cell));
      for(const p of setup){const d=this.#player(p.id);if(d.side!==side)throw new Error('Joueur adverse');d.status='standing';d.cell=p.cell;this.#board.set(d.id,side,p.cell,true);this.#log.append('placement',{player:d.id,cell:p.cell});}
    }
    coords(o.ballCell);if(this.#board.occupant(o.ballCell)!==-1)throw new Error('Le scénario exige un ballon libre sur une case vide');
    this.#ball={kind:'loose',cell:o.ballCell};this.#log.append('ball-loose',{cell:o.ballCell});this.#log.append('turn-start',{side:this.#side});
  }
  #physical(side:Side):Side{return this.#reversed?other(side):side;}
  #player(id:number):Dynamic{const p=this.#players.get(id);if(!p)throw new Error('Joueur inconnu');return p;}
  #ready():void{if(this.#pending)throw new Error('Résolution réglementaire en attente');if(this.#scorer!==null)throw new Error('Drive terminé');}
  #acting():Dynamic{this.#ready();if(!this.#active)throw new Error('Aucune activation');return this.#player(this.#active.id);}
  get side():Side{return this.#side;}
  get ball():Ball{return {...this.#ball};}
  get pending():Pending|null{return this.#pending?{...this.#pending}:null;}
  get scorer():Side|null{return this.#scorer;}
  get activation():Readonly<{id:number;action:Action}>|null{return this.#active?{...this.#active}:null;}
  player(id:number){const p=this.#player(id);return Object.freeze({...p});}
  occupant(c:number):number{return this.#board.occupant(c);}
  zone(side:Side,c:number):number{return this.#board.zone(side,c);}
  events(){return this.#log.snapshot();}
  begin(id:number,action:Action):void{
    this.#ready();if(this.#active)throw new Error('Activation déjà ouverte');
    if(!actions.includes(action))throw new Error('Action inconnue');
    const p=this.#player(id);if(p.side!==this.#side||p.activated||p.cell===null||!['standing','prone'].includes(p.status))throw new Error('Joueur indisponible');
    if(action==='block'&&p.status!=='standing')throw new Error('Blocage interdit à terre');
    if(action!=='move'&&action!=='block'&&this.#used.has(action))throw new Error('Action collective consommée');
    if(action!=='move'&&action!=='block')this.#used.add(action);
    p.activated=true;p.spent=0;this.#active={id,action};this.#log.append('action-start',{player:id,action});
  }
  stand():void{
    const p=this.#acting();if(p.status!=='prone'||p.spent!==0||p.cell===null||this.#active!.action==='block')throw new Error('Redressement interdit');
    if(p.player.profile.ma<3)throw new Error('Redressement à 4+ hors profils initiaux');
    p.status='standing';p.spent=3;this.#board.set(p.id,p.side,p.cell,true);this.#log.append('stand',{player:p.id,spent:3});
  }
  #roll(p:Dynamic,check:Check,required:number,destination:number):boolean{
    const roll=this.#rng.die(6);this.#log.append('dice-roll',{player:p.id,check,roll,required});
    if(roll>=required)return true;
    this.#pending={player:p.id,check,roll,destination,required};
    this.#log.append('resolution-pending',{player:p.id,check,destination});return false;
  }
  step(destination:number):void{
    const p=this.#acting();if(p.cell===null||p.status!=='standing'||this.#active!.action==='block')throw new Error('Déplacement interdit');
    if(!neighbors(p.cell).includes(destination)||this.#board.occupant(destination)!==-1)throw new Error('Destination interdite');
    const [x]=coords(p.cell);if(this.#ball.kind==='held'&&this.#ball.player===p.id&&x===(this.#physical(p.side)===0?25:0))throw new Error('Le porteur doit marquer');
    const from=p.cell,enemy=other(p.side),profile=p.player.profile;
    const checks=movementCheck(profile.ag,this.#board.zone(enemy,from),this.#board.zone(enemy,destination),p.spent,profile.ma,profile.skills.includes(SKILLS.Sprint),this.#weather);
    // Commit the step only after its movement checks succeed. On failure
    // the continuation records the destination for the future knockdown resolver.
    if(checks.dodge!==null&&!this.#roll(p,'dodge',checks.dodge,destination))return;
    if(checks.gfi!==null&&!this.#roll(p,'gfi',checks.gfi,destination))return;
    this.#board.set(p.id,p.side,destination,true);p.cell=destination;p.spent++;this.#log.append('move',{player:p.id,from,to:destination,spent:p.spent});
    if(this.#ball.kind==='loose'&&this.#ball.cell===destination){
      const mod=1-this.#board.zone(enemy,destination)-(this.#weather==='rain'?1:0);
      let required=2;while(required<6&&!agilitySuccess(profile.ag,required,mod))required++;
      if(!this.#roll(p,'pickup',required,destination))return;
      this.#ball={kind:'held',player:p.id};this.#log.append('pickup',{player:p.id,cell:destination});
    }
  }
  finishAction():void{
    const p=this.#acting();
    // These declarations are tracked, but their effects are not implemented.
    if(this.#active!.action!=='move')throw new Error('Résolution de cette action non implémentée');
    this.#log.append('action-end',{player:p.id});this.#active=null;
    if(this.#ball.kind==='held'){const carrier=this.#player(this.#ball.player);if(carrier.cell!==null&&carrier.status==='standing'&&carrier.side===this.#side&&coords(carrier.cell)[0]===(this.#physical(carrier.side)===0?25:0)){this.#scorer=carrier.side;this.#log.append('touchdown',{side:carrier.side,player:carrier.id});}}
  }
  endTurn():void{
    this.#ready();if(this.#active)throw new Error('Activation encore ouverte');
    this.#log.append('turn-end',{side:this.#side});this.#side=other(this.#side);this.#used.clear();
    for(const p of this.#players.values())if(p.side===this.#side){p.activated=false;p.spent=0;}
    this.#log.append('turn-start',{side:this.#side});
  }
  assertConsistent():void{
    this.#board.assertConsistent();
    for(const p of this.#players.values())if(p.cell!==null&&this.#board.occupant(p.cell)!==p.id)throw new Error('Position incohérente');
    if(this.#ball.kind==='held'){const p=this.#player(this.#ball.player);if(p.cell===null||p.status!=='standing')throw new Error('Porteur incohérent');}
  }
}
