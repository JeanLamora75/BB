import type {Event,Side,Team} from '../index.js';

/** Projection conservatrice du journal v1. Aucun événement hypothétique d'IA. */
export interface IndividualStats {
  readonly id:number;
  readonly side:Side;
  readonly rosterId:string;
  readonly actions:number;
  readonly byAction:Readonly<Record<string,number>>;
  readonly touchdowns:number;
  readonly pickups:number;
  readonly catches:number;
  readonly passesAttempted:number;
  readonly accurateThrows:number;
  /** Null : la causalité passe -> réception n'est pas certifiée en v1. */
  readonly completedPasses:null;
  readonly interceptions:null;
  readonly blocks:number;
  readonly fouls:number;
  readonly knockdownsSuffered:number;
  readonly teamRerolls:number;
  readonly skillRerolls:number;
  readonly injuriesCaused:null;
  readonly starPlayerPoints:null;
}
export interface IndividualReport {
  readonly schema:'bb-individual-stats-v1';
  readonly players:readonly IndividualStats[];
  readonly limitations:readonly string[];
  readonly unassigned:Readonly<Record<string,number>>;
}
const LIMITATIONS=Object.freeze([
  'Passes complétées : le journal v1 ne lie pas sans ambiguïté passe, réception et rebonds.',
  'Interceptions : le journal v1 ne certifie pas un résultat terminal attribué.',
  'Blessures causées : les événements injury ne portent pas toujours le responsable ni le type de sortie réglementaire.',
  'XP : aucun calcul tant que touchdown, passes, interceptions, sorties éligibles et MVP ne sont pas distingués.',
  'Relances de blocage : block-reroll ne porte pas le joueur et reste non attribuée.'
]);
function idOf(v:unknown):number|null {return typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<32?v:null;}
function sideOf(id:number):Side {return id<16?0:1;}
export function individualStats(events:readonly Event[],teams:readonly [Team,Team]):IndividualReport {
  const out=new Map<number,{
    id:number;side:Side;rosterId:string;actions:number;byAction:Record<string,number>;
    touchdowns:number;pickups:number;catches:number;passesAttempted:number;
    accurateThrows:number;blocks:number;fouls:number;knockdownsSuffered:number;
    teamRerolls:number;skillRerolls:number;
  }>();
  for(const side of [0,1] as const)teams[side].players.forEach((p,i)=>{
    if(i>=16)throw new Error('Effectif incompatible avec identifiants numériques');
    const id=side*16+i;
    out.set(id,{id,side,rosterId:`${side}:${p.id}`,actions:0,byAction:{},
      touchdowns:0,pickups:0,catches:0,passesAttempted:0,accurateThrows:0,
      blocks:0,fouls:0,knockdownsSuffered:0,teamRerolls:0,skillRerolls:0});
  });
  const unassigned:Record<string,number>={};
  const note=(kind:string)=>{unassigned[kind]=(unassigned[kind]??0)+1;};
  let previous=-1;
  for(const e of events){
    if(e.version!==1||e.seq!==previous+1)throw new Error('Journal v1 non contigu');
    previous=e.seq;
    const d=e.data;
    const key=e.type==='block-roll'?'attacker':e.type==='foul-armor'?'attacker':'player';
    const id=idOf(d[key]);
    const p=id===null?undefined:out.get(id);
    switch(e.type){
      case 'action-start':
        if(!p){note('action-start');break;}
        if(typeof d.action!=='string'){note('action-invalid');break;}
        p.actions++;p.byAction[d.action]=(p.byAction[d.action]??0)+1;break;
      case 'touchdown':if(p)p.touchdowns++;else note('touchdown');break;
      case 'pickup':if(p)p.pickups++;else note('pickup');break;
      case 'catch':if(p)p.catches++;else note('catch');break;
      case 'pass-roll':if(p){p.passesAttempted++;if(d.result==='accurate')p.accurateThrows++;}else note('pass-roll');break;
      case 'block-roll':if(p)p.blocks++;else note('block-roll');break;
      case 'foul-armor':if(p)p.fouls++;else note('foul-armor');break;
      case 'knockdown':if(p)p.knockdownsSuffered++;else note('knockdown');break;
      case 'dice-reroll':
        if(p&&d.source==='team')p.teamRerolls++;
        else if(p&&d.source==='skill')p.skillRerolls++;
        else note('dice-reroll');
        break;
      case 'block-reroll':note('block-reroll');break;
      case 'injury':case 'foul-injury':case 'crowd-injury':case 'kickoff-injury':
        note('injury-cause-unavailable');break;
    }
  }
  return Object.freeze({schema:'bb-individual-stats-v1' as const,
    players:Object.freeze([...out.values()].map(p=>Object.freeze({...p,byAction:Object.freeze({...p.byAction}),
      completedPasses:null,interceptions:null,injuriesCaused:null,starPlayerPoints:null}))),
    limitations:LIMITATIONS,unassigned:Object.freeze({...unassigned})});
}
