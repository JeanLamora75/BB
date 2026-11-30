import {cell,coords,neighbors,type Side,type Rng} from '../index.js';
import {validateSetup,kickScatter} from './rules.js';
import type {Placement} from './drive.js';
type Setup=readonly [readonly Placement[],readonly Placement[]];
type Dice=Pick<Rng,'die'|'uniform'>;
const DIR=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]] as const;
export function kickoffScatter(physical:Side,target:number,rng:Dice):number|null{const [dx,dy]=DIR[rng.uniform(8)]!;return kickScatter(physical,target,dx,dy,rng.die(6));}
export function kickoffBounce(physical:Side,origin:number,rng:Dice):number|null{const [x,y]=coords(origin),[dx,dy]=DIR[rng.uniform(8)]!;const a=x+dx,b=y+dy;if(a<0||a>=26||b<0||b>=15||(a<13)!==(physical===0))return null;return cell(a,b);}
export function perfectDefence(setup:Setup,kicker:Side,physical:Side,replacement:readonly Placement[]):Setup{
 const old=setup[kicker];if(replacement.length!==old.length||new Set(replacement.map(p=>p.id)).size!==old.length||replacement.some(p=>!old.some(q=>q.id===p.id)))throw new Error('Identités modifiées');
 validateSetup(physical,old.length,replacement.map(p=>p.cell));
 return kicker===0?[replacement.map(p=>({...p})),setup[1]]:[setup[0],replacement.map(p=>({...p}))];
}
export function quickSnap(setup:Setup,receiver:Side,moves:readonly Placement[]):Setup{
 const result=setup.map(a=>a.map(p=>({...p}))) as [Placement[],Placement[]];
 const used=new Set<number>();
 for(const m of moves){const i=result[receiver].findIndex(p=>p.id===m.id);if(i<0||used.has(m.id)||!neighbors(result[receiver][i]!.cell).includes(m.cell)||result.flat().some(p=>p.cell===m.cell))throw new Error('Surprise illégale');used.add(m.id);result[receiver][i]={...m};}
 return result;
}
export function highKick(setup:Setup,receiver:Side,landing:number|null,id:number):Setup{
 if(landing===null||setup.flat().some(p=>p.cell===landing))throw new Error('Chandelle impossible');
 coords(landing);const p=setup[receiver].find(p=>p.id===id);
 if(!p||setup[1-receiver as Side].some(q=>neighbors(q.cell).includes(p.cell)))throw new Error('Joueur non éligible');
 const result=setup.map(a=>a.map(q=>q.id===id?{id,cell:landing}:{...q})) as [Placement[],Placement[]];return result;
}
export function touchbackRecipient(setup:Setup,receiver:Side,id:number):number{if(!setup[receiver].some(p=>p.id===id))throw new Error('Bénéficiaire illégal');return id;}
