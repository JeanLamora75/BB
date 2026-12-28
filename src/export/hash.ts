import {canonicalJson} from './canonical.js';
import type {MatchDiagnostic} from '../ai/match.js';
import {individualStats} from '../stats/individual.js';

// Structural interface to the standard Web Crypto API, usable in Node >=22
// and secure browser contexts without adding DOM or Node types to the engine.
export interface HashProvider{
 readonly subtle:{digest(algorithm:string,data:Uint8Array):Promise<ArrayBuffer>};
}
type Utf8Encoder={encode(value:string):Uint8Array};
type Runtime={crypto?:HashProvider;TextEncoder?:new()=>Utf8Encoder};
export async function sha256(text:string,provider?:HashProvider):Promise<string>{
 const runtime=globalThis as unknown as Runtime;
 const crypto=provider??runtime.crypto;
 if(!crypto||!runtime.TextEncoder)throw new Error('SHA-256 indisponible : Web Crypto et TextEncoder requis');
 const bytes=new runtime.TextEncoder().encode(text);
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function hashCanonical(value:unknown,provider?:HashProvider):Promise<string>{
 return sha256(canonicalJson(value),provider);
}
export async function matchFingerprints(result:MatchDiagnostic,provider?:HashProvider){
 const r=result.replay;
 const values={
  metadata:r.metadata,
  result:{score:result.score,turns:result.turns,steps:result.steps,expanded:result.expanded},
  individual:individualStats(result.events,r.metadata.teams),
  j0:r.j0,j1:r.j1,j2:r.j2,j3:r.j3,
  journal:r.j2.events,states:r.j2.frames,
  ...(r.v2xDiagnostics?{v2xDiagnostics:r.v2xDiagnostics,v2xBonusDiagnostics:r.v2xBonusDiagnostics??[]}:{})
 };
 const hashes=await Promise.all(Object.entries(values).map(async ([key,value])=>[key,await hashCanonical(value,provider)] as const));
 const sections=Object.fromEntries(hashes);
 return {schema:'bb-fingerprints-v1' as const,algorithm:'SHA-256' as const,canonical:'bb-canonical-json-v1' as const,sections,combined:await hashCanonical(sections,provider)};
}
