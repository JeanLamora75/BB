import type {MatchState} from "./state.js";
import {calculateReach,calculateReachAlternatives} from "./reach.js";
type Options={spent?:number;blizzard?:boolean;leapUsed?:boolean};
type LuglMap=ReturnType<typeof calculateReach>;
type DrefsanteMap=ReturnType<typeof calculateReachAlternatives>;
type Entry={lugl?:LuglMap;drefsante?:DrefsanteMap};
/** Cache scope is an immutable match snapshot, not a mutable global board.
 * Distinct snapshots are isolated; callers must not mutate cached results.
 */
export class ReachCache{
 private snapshots=new WeakMap<MatchState,Map<string,Entry>>();
 private entry(match:MatchState,playerId:string,options:Options){
  const player=match.players.find(p=>p.id===playerId);
  if(!player)throw new Error("unknown reach player");
  let entries=this.snapshots.get(match);
  if(!entries){entries=new Map();this.snapshots.set(match,entries);}
  const key=JSON.stringify([playerId,options.spent??0,options.blizzard??false,options.leapUsed??false]);
  let entry=entries.get(key);
  if(!entry){entry={};entries.set(key,entry);}
  return {player,entry};
 }
 lugl(match:MatchState,playerId:string,options:Options={}):LuglMap{
  const {player,entry}=this.entry(match,playerId,options);
  return entry.lugl??=calculateReach(match,player,options);
 }
 drefsante(match:MatchState,playerId:string,options:Options={}):DrefsanteMap{
  const {player,entry}=this.entry(match,playerId,options);
  return entry.drefsante??=calculateReachAlternatives(match,player,options);
 }
 invalidate(match:MatchState):void{this.snapshots.delete(match);}
 clear():void{this.snapshots=new WeakMap();}
}
