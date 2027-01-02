import {cleanNativeDistanceCache} from "./drefsante-distance.js";
import {clearNativeNeighbourBuffers} from "./drefsante-neighbour-cache.js";
import {exportNativeReach} from "./drefsante-reach-export.js";
import {onPitch,type MatchState,type Position} from "./state.js";
import {calculateReach,calculateReachAlternatives,type DrefsanteReachOptions} from "./reach.js";
type Options={spent?:number;blizzard?:boolean;leapUsed?:boolean};
type DrefsanteOptions=DrefsanteReachOptions;
type LuglMap=ReturnType<typeof calculateReach>;
type DrefsanteMap=ReturnType<typeof calculateReachAlternatives>;
type NativeSquarePaths=Readonly<{best?:import("./reach.js").ReachNode;paths:readonly import("./reach.js").ReachNode[]}>;
type Entry={lugl?:LuglMap;drefsante?:DrefsanteMap;squares?:Map<number,NativeSquarePaths>;movementSquares?:Map<number,NativeSquarePaths>};
/** Cache scope is an immutable match snapshot, not a mutable global board.
 * Distinct snapshots are isolated; callers must not mutate cached results.
 */
export class ReachCache{
 private snapshots=new WeakMap<MatchState,Map<string,Entry>>();
 private entry(match:MatchState,playerId:string,options:DrefsanteOptions,excluded:readonly number[]=[]){
  const player=match.players.find(p=>p.id===playerId);
  if(!player)throw new Error("unknown reach player");
  let entries=this.snapshots.get(match);
  if(!entries){entries=new Map();this.snapshots.set(match,entries);}
  const key=JSON.stringify([playerId,options.spent??0,options.blizzard??false,options.leapUsed??false,excluded,options.dodgeUsed??false,options.sureFeetUsed??false,options.proUsed??false,options.dodgeAttempted??false,options.bloodLustRollDone??false,options.nativeMovement?[options.nativeMovement.phase,options.nativeMovement.movementSpent,options.nativeMovement.remainingGfi,options.nativeMovement.notStarted,options.nativeMovement.inOppositeTackleZone]:null]);
  let entry=entries.get(key);
  if(!entry){entry={};entries.set(key,entry);}
  return {player,entry};
 }
 lugl(match:MatchState,playerId:string,options:Options={}):LuglMap{
  const {player,entry}=this.entry(match,playerId,options);
  return entry.lugl??=calculateReach(match,player,options);
 }
 private drefsanteEntry(match:MatchState,playerId:string,options:DrefsanteOptions){
  const excluded=[...new Set((options.excludedDestinations??[]).map(p=>{
   if(!onPitch(match,p))throw new Error("invalid excluded reach destination");
   return p.y*match.width+p.x;
  }))].sort((a,b)=>a-b);
  return this.entry(match,playerId,options,excluded);
 }
 drefsante(match:MatchState,playerId:string,options:DrefsanteOptions={}):DrefsanteMap{
  const {player,entry}=this.drefsanteEntry(match,playerId,options);
  return entry.drefsante??=calculateReachAlternatives(match,player,options);
 }
 private nativeOptions(options:DrefsanteOptions):DrefsanteOptions{
  return options.nativeMovement?options:{...options,nativeMovement:{phase:"play",movementSpent:options.spent??0,remainingGfi:2,notStarted:true,inOppositeTackleZone:false}};
 }
 /** The first query calculates the entire map, including a failed destination.
  * Each square has a stable result object for this actor and snapshot. */
 getPathsToGoToSquare(match:MatchState,playerId:string,destination:Position,options:DrefsanteOptions={}):NativeSquarePaths{
  return this.squarePaths(match,playerId,destination,this.nativeOptions(options),true);
 }
 /** Raw movement estimates for callers that apply their own qualified tactical
  * probability policy (notably D12 support). No second propagation per square. */
 getMovementPathsToSquare(match:MatchState,playerId:string,destination:Position,options:DrefsanteOptions={}):NativeSquarePaths{
  return this.squarePaths(match,playerId,destination,options,false);
 }
 private squarePaths(match:MatchState,playerId:string,destination:Position,options:DrefsanteOptions,native:boolean):NativeSquarePaths{
  const {entry}=this.drefsanteEntry(match,playerId,options);
  const map=this.drefsante(match,playerId,options);
  if(!onPitch(match,destination))return {paths:[]};
  const key=destination.y*match.width+destination.x;
  const squares=native?(entry.squares??=new Map()):(entry.movementSquares??=new Map());
  let result=squares.get(key);
  if(!result){
   const origin=map.origin.position,stationary=native&&map.stationary&&origin.x===destination.x&&origin.y===destination.y;
   const best=stationary?map.origin:map.bestPaths.get(key);
   result={best,paths:stationary?[map.origin]:map.alternatives.get(key)??[]};
   squares.set(key,result);
  }
  return result;
 }
 isNativeReachCalculated(match:MatchState,playerId:string,options:DrefsanteOptions={}):boolean{
  return this.drefsanteEntry(match,playerId,this.nativeOptions(options)).entry.drefsante!==undefined;
 }
 getPossibleMoves(match:MatchState,playerId:string,options:DrefsanteOptions={}){
  const player=match.players.find(p=>p.id===playerId);
  if(!player||player.used)return [];
  const map=this.drefsante(match,playerId,this.nativeOptions(options));
  return exportNativeReach(map,match.width);
 }
 /** Utilities.cleanCached: do not invalidate paths or neighbour buffers. */
 cleanCached(match:MatchState):void{cleanNativeDistanceCache(match);}
 /** FFAIProxy.updatePlayer resets only the updated player's native path flag.
  * The caller supplies a new immutable snapshot for any actual state change. */
 invalidateNativePlayer(match:MatchState,playerId:string):void{
  const entries=this.snapshots.get(match);
  if(!entries)return;
  for(const [key,entry] of entries){
   if(JSON.parse(key)[0]!==playerId)continue;
   if(entry.lugl){delete entry.drefsante;delete entry.squares;delete entry.movementSquares;}
   else entries.delete(key);
  }
 }
 /** Utilities.clearBuffersBecauseOnePlayerHasMoved: both opposing sides only. */
 clearBuffersBecauseOnePlayerHasMoved(match:MatchState):void{clearNativeNeighbourBuffers(match);}
 invalidate(match:MatchState):void{this.snapshots.delete(match);this.cleanCached(match);this.clearBuffersBecauseOnePlayerHasMoved(match);}
 clear():void{this.snapshots=new WeakMap();}
}
