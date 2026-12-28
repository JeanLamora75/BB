import {coords} from '../../index.js';
import {zones,type TacticalView} from '../paths.js';
import {analyzeGlobalThreat} from './defense.js';
import {macroContext,validMacroPath,type MacroAction,type MoveMacro} from './macro-actions.js';

export function defensiveBand(y:number):'upper-wing'|'center'|'lower-wing'{
 return y<4?'upper-wing':y>=11?'lower-wing':'center';
}
export function defensiveScreens(view:TacticalView,actions:readonly MacroAction[],limit=64){
 if(!Number.isSafeInteger(limit)||limit<0)throw new RangeError('Invalid screen budget');
 const map=macroContext(view)==='normal'?analyzeGlobalThreat(view):null;
 type Role='screen'|'deep-cover'|'wing-cover'|'redistribute'|'reinforce';
 type Intent=Readonly<{action:MoveMacro;roles:readonly Role[];gained:readonly number[];lost:readonly number[];reinforced:readonly number[];weakened:readonly number[];deepGain:number;pressureGain:number;lostReceivers:readonly number[];conditional:true}>;
 const intents:Intent[]=[];let checked=0,truncated=false;
 if(map){
  const anchor=map.carrier.carrierCell;
  const distance=(a:number,b:number)=>{const [x,y]=coords(a),[u,v]=coords(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};
  const lanes=map.lanes.filter(l=>!l.occupiedByOpponent);
  const coverage=(v:TacticalView,at:number)=>zones(v,v.side,at)+Number(v.players.some(p=>p.side===v.side&&p.cell===at));
  const baseline=lanes.map(l=>coverage(view,l.cell));
  const candidates=actions.filter((a):a is MoveMacro=>a.kind==='move'&&a.player===a.path.player&&!a.path.hasBall&&validMacroPath(view,a.path));
  // Alternate actors and destination bands before spending geometric checks.
  const groups=new Map<string,MoveMacro[]>();
  for(const a of candidates){const key=JSON.stringify([a.player,defensiveBand(coords(a.path.destination)[1])]);const g=groups.get(key)??[];g.push(a);groups.set(key,g);}
  const ordered:MoveMacro[]=[];
  for(let i=0;ordered.length<candidates.length;i++)for(const g of groups.values())if(g[i])ordered.push(g[i]!);
  for(const a of ordered){
   if(checked>=limit){truncated=true;break;}checked++;
   const actor=view.players.find(p=>p.id===a.player);
   if(!actor||actor.cell===null)continue;
   const projected:TacticalView={...view,players:view.players.map(p=>p.id===a.player?{...p,cell:a.path.destination,status:'standing' as const}:p)};
   const gained:number[]=[],lost:number[]=[],reinforced:number[]=[],weakened:number[]=[];
   let deepGain=0,wingGain=0;
   lanes.forEach((l,i)=>{
    const before=baseline[i]!,after=coverage(projected,l.cell);
    if(before===0&&after>0)gained.push(l.cell);
    if(before>0&&after===0)lost.push(l.cell);
    if(before>0&&after>before)reinforced.push(l.cell);
    if(after>0&&after<before)weakened.push(l.cell);
    const delta=Number(after>0)-Number(before>0);
    if(l.distance<=map.carrier.distance/2)deepGain+=delta;
    if(defensiveBand(coords(l.cell)[1])!=='center')wingGain+=delta;
   });
   const pressureGain=zones(projected,view.side,anchor)-zones(view,view.side,anchor);
   const lostReceivers=map.receivers.filter(r=>zones(view,view.side,r.cell)>0&&zones(projected,view.side,r.cell)===0).map(r=>r.player);
   const roles:Role[]=[];
   if(gained.length)roles.push('screen');
   if(deepGain>0)roles.push('deep-cover');
   if(wingGain>0)roles.push('wing-cover');
   if(reinforced.length)roles.push('reinforce');
   if(distance(actor.cell,anchor)<=2&&distance(a.path.destination,anchor)>2&&(gained.length||reinforced.length))roles.push('redistribute');
   if(roles.length)intents.push(Object.freeze({action:a,roles:Object.freeze(roles),gained:Object.freeze(gained),lost:Object.freeze(lost),reinforced:Object.freeze(reinforced),weakened:Object.freeze(weakened),deepGain,pressureGain,lostReceivers:Object.freeze(lostReceivers),conditional:true}));
  }
 }
 return Object.freeze({intents:Object.freeze(intents),diagnostics:Object.freeze({checked,truncated,searchTruncated:actions.some(a=>a.kind!=='end-turn'&&a.searchTruncated),coverage:'geometric-envelope-only' as const})});
}
