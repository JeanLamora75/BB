import { assertState, type MatchState } from "./state.js";

export type ActivationKind = "move" | "block" | "blitz" | "pass" | "handoff" | "foul";
export type TurnResources = Readonly<{
  blitz: boolean; pass: boolean; handoff: boolean; foul: boolean; teamReroll?: boolean;
}>;
export type Activation = Readonly<{
  playerId: string; kind: ActivationKind; movementSpent: number; blockSpent?: boolean; leapUsed?: boolean; bloodLustActive?: boolean; bloodLustRollDone?: boolean; traitRollsDone?: boolean;
}>;
export type TurnState = Readonly<{
  match: MatchState; resources: TurnResources; activation: Activation | null;
  /** Native selected pawn may remain selected after its unsuccessful activation. */
  unfedSelectedId?: string;
  pendingBomb?: Readonly<{holderId:string;originalThrowerId:string;catchUsed?:readonly string[]}>;
}>;
export function beginTurn(match: MatchState): TurnState {
  assertState(match);
  if (match.turns[match.activeSide] >= 8) throw new Error("no remaining turn");
  const turns: [number, number] = [...match.turns];
  turns[match.activeSide]++;
  return { match: { ...match, turns, players: match.players.map(p =>
    p.side === match.activeSide ? { ...p, used: false, ...(p.usedSkills?{usedSkills:[]}: {}) } : p.usedSkills ? {...p,usedSkills:[]} : p) },
    resources: { blitz: true, pass: true, handoff: true, foul: true, teamReroll: true }, activation: null };
}
export function beginActivation(t: TurnState, playerId: string, kind: ActivationKind): TurnState {
  if (t.activation||t.pendingBomb) throw new Error("activation or bomb rethrow already in progress");
  const p = t.match.players.find(p => p.id === playerId);
  if (!p || p.side !== t.match.activeSide || p.used || p.position === null || p.posture === "stunned")
    throw new Error("ineligible player");
  if (kind === "block" && p.posture !== "standing")
    throw new Error("prone block requires a dedicated skill transition");
  let resources = t.resources;
  if (kind !== "move" && kind !== "block") {
    if (!resources[kind]) throw new Error("team action already used");
    resources = { ...resources, [kind]: false };
  }
  return { ...t, ...(t.unfedSelectedId?{unfedSelectedId:undefined}:{}), resources, activation: { playerId, kind, movementSpent: 0, blockSpent: false } };
}
export function finishActivation(t: TurnState): TurnState {
  if (!t.activation) throw new Error("no active player");
  const id = t.activation.playerId;
  return { ...t, ...(t.match.players.find(p=>p.id===id)?.bloodLustActive?{unfedSelectedId:id}:{}), activation: null, match: { ...t.match,
    players: t.match.players.map(p => p.id === id ? { ...p, used: true } : p) } };
}
// This module only models the activation lifecycle. Action legality, turnover,
// stunned recovery, skill exceptions and half transitions require rule modules.

export function canUseTeamReroll(t: TurnState): boolean {
  return t.resources.teamReroll === true && t.match.rerolls[t.match.activeSide] > 0;
}
export function consumeTeamReroll(t: TurnState): TurnState {
  if (!canUseTeamReroll(t)) throw new Error("team reroll unavailable");
  const rerolls: [number, number] = [...t.match.rerolls];
  rerolls[t.match.activeSide]--;
  return { ...t, resources: { ...t.resources, teamReroll: false }, match: { ...t.match, rerolls } };
}

/** Consume the movement resource before resolving a legal leap attempt.
 * Destination legality and physical outcome belong to the leap transition.
 */
export function consumeLeap(t:TurnState):TurnState{
 const a=t.activation;
 if(!a||(!["move","blitz","foul"].includes(a.kind))||a.leapUsed)throw new Error("leap unavailable");
 const p=t.match.players.find(p=>p.id===a.playerId);
 if(!p?.position||p.posture!=="standing"||!p.skills.includes("Leap"))throw new Error("ineligible leap player");
 if(a.movementSpent+2>p.ma+(p.skills.includes("Sprint")?3:2))throw new Error("movement exhausted");
 return {...t,activation:{...a,leapUsed:true,movementSpent:a.movementSpent+2}};
}
