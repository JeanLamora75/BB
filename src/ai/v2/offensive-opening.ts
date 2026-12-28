import {coords,neighbors} from '../../index.js';
import {eligible,findPaths,SearchBudget,type TacticalView} from '../paths.js';
import {macroContext,validMacroPath,type MacroAction,type MoveMacro} from './macro-actions.js';
import {terminalValid} from './macro-executor.js';
import type {CombatMacro} from './combat-macros.js';
import {generateCollectiveOpenings} from './collective-openings.js';
import type {DestinationEntry} from './macro-actions.js';

export type OpeningIntent=Readonly<{kind:'allied-clearance'|'block-opening'|'blitz-opening';first:MoveMacro|CombatMacro;holder:number;side:TacticalView['side'];half:number;turn:number;laneCell:number;obstacle:number;conditional:true}>;
export function offensiveOpenings(view:TacticalView,actions:readonly MacroAction[],combat:readonly CombatMacro[],entries:readonly DestinationEntry[],limit=64){
 if(!Number.isSafeInteger(limit)||limit<0)throw new RangeError('Invalid opening limit');
 const intents:OpeningIntent[]=[];
 const empty=()=>Object.freeze({intents:Object.freeze(intents),prepared:Object.freeze([]),diagnostics:Object.freeze({omitted:0,preparedOmitted:0,coverage:'supplied-actions-only' as const})});
 if(macroContext(view)!=='normal'||!view.match||view.ball.kind!=='held')return empty();
 const holder=view.ball.player,p=view.players.find(q=>q.id===holder&&q.side===view.side);
 if(!p||p.cell===null||!eligible(view,p))return empty();
 const origin=p.cell,distance=(at:number)=>Math.abs(view.attackX-coords(at)[0]);
 const forward=new Set(neighbors(origin).filter(c=>distance(c)<distance(origin)));
 for(const a of actions){
  if(a.kind!=='move'||a.player===holder||a.player!==a.path.player||a.path.hasBall||!validMacroPath(view,a.path))continue;
  const q=view.players.find(q=>q.id===a.player);
  if(!q||q.cell===null||!forward.has(q.cell)||forward.has(a.path.destination))continue;
  intents.push(Object.freeze({kind:'allied-clearance',first:a,holder,side:view.side,half:view.match.half,turn:view.match.turns[view.side],laneCell:q.cell,obstacle:q.id,conditional:true}));
 }
 for(const a of combat){
  if(a.player===holder||a.player!==a.path.player||a.path.hasBall||a.kind==='blitz'&&view.used.includes('blitz')||!validMacroPath(view,a.path,true)||!terminalValid(view,a,true))continue;
  const q=view.players.find(q=>q.id===a.target&&q.side!==view.side);
  if(!q||q.cell===null||!forward.has(q.cell)||a.path.destination===q.cell)continue;
  intents.push(Object.freeze({kind:a.kind==='block'?'block-opening':'blitz-opening',first:a,holder,side:view.side,half:view.match.half,turn:view.match.turns[view.side],laneCell:q.cell,obstacle:q.id,conditional:true}));
 }
 const ranked=[...intents].sort((a,b)=>b.first.path.success-a.first.path.success||a.first.path.spent-b.first.path.spent);
 const selected:OpeningIntent[]=[];
 for(const kind of ['allied-clearance','block-opening','blitz-opening'] as const){
  const a=ranked.find(x=>x.kind===kind);if(a&&selected.length<limit)selected.push(a);
 }
 for(const a of ranked)if(selected.length<limit&&!selected.includes(a))selected.push(a);
 const prepared=generateCollectiveOpenings(view,entries,limit);
 return Object.freeze({intents:Object.freeze(selected),prepared:prepared.candidates,diagnostics:Object.freeze({omitted:intents.length-selected.length,preparedOmitted:prepared.omitted,coverage:'supplied-actions-only' as const})});
}
// Only call with a settled successor in the same turn (real or projected).
// A knockdown alone does not clear a square; actual occupancy is decisive.
export function exploitOpening(view:TacticalView,intent:OpeningIntent,budget:SearchBudget){
 const holder=view.players.find(p=>p.id===intent.holder&&p.side===view.side);
 if(macroContext(view)!=='normal'||view.side!==intent.side||view.match?.half!==intent.half||view.match?.turns[view.side]!==intent.turn||view.ball.kind!=='held'||view.ball.player!==intent.holder||!holder||holder.cell===null||!eligible(view,holder)||view.players.some(p=>p.cell===intent.laneCell))return Object.freeze({paths:Object.freeze([]),expanded:0,truncated:false,available:false});
 const origin=holder.cell;
 const result=findPaths(view,holder.id,budget,false,'objective');
 const paths=result.paths.filter(p=>p.hasBall&&p.steps.some(s=>s.kind!=='stand'&&s.to===intent.laneCell)&&Math.abs(view.attackX-coords(p.destination)[0])<Math.abs(view.attackX-coords(origin)[0]));
 return Object.freeze({paths:Object.freeze(paths),expanded:result.expanded,truncated:result.exhausted,available:true});
}
